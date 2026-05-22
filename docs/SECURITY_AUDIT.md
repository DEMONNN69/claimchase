# Security Audit — ClaimChase / AmicusClaims

**Date:** 2026-05-22  
**Audited by:** Claude (claude-sonnet-4-6)  
**Scope:** Full codebase — Django backend, React/TypeScript frontend

---

## CRITICAL

### 1. Weak encryption key derivation
**File:** `backend/claimchase/settings/base.py:251`

```python
ENCRYPTION_KEY = SECRET_KEY[:32]  # First 32 chars of SECRET_KEY
```

Django's default `SECRET_KEY` has a hardcoded insecure default (`'django-insecure-change-me-in-production'`). If the env var is missing in production, all stored Gmail refresh tokens are trivially decryptable. Even with the SHA256 hash applied in `GmailEncryption`, the weak default is dangerous.

**Fix:** Add a dedicated `FERNET_KEY` env var. Generate with:
```python
from cryptography.fernet import Fernet
print(Fernet.generate_key().decode())
```
Then use it directly in `GmailEncryption._get_fernet_key()` instead of deriving from `SECRET_KEY`.

---

### 2. `download_document` endpoint has no authentication
**File:** `backend/claimchase/apps/grievance_core/views.py:324`

```python
@action(detail=True, methods=['get'], url_path='document-download', permission_classes=[])
```

`permission_classes=[]` removes all auth. The only gate is an Origin/Referer header check — both are trivially spoofable by any HTTP client. The temp token is the secondary gate but it can be obtained by any authenticated user via the normal flow.

**Fix:** Add `IsAuthenticated` back to `permission_classes`. Validate that `token_data['user_id']` matches `request.user.id`.

---

### 3. `document_proxy` redirects expose raw Cloudinary URLs
**File:** `backend/claimchase/apps/grievance_core/views.py:1163`

```python
return HttpResponseRedirect(file_url)  # exposes full Cloudinary URL to browser
```

The browser follows the redirect, making the permanent Cloudinary URL visible in the network tab. This URL can be shared without authentication indefinitely.

**Fix:** Proxy the content server-side (stream the response) rather than redirecting. Alternatively, use signed Cloudinary URLs with short TTL (e.g., 60 seconds).

---

### 4. Raw exception messages returned to clients
**Files:** `backend/claimchase/apps/grievance_core/views.py:307`, `:680`, `:769`, `:984`

```python
'message': f'Failed to upload document: {str(e)}',
'error': str(e),
```

Raw `str(e)` in error responses exposes internal paths, DB schema, library names, and stack details to end users.

**Fix:** Log the full error server-side; return a generic message to the client in production.

---

### 5. `google_callback` has no OAuth state parameter (CSRF risk)
**File:** `backend/claimchase/apps/users/views.py:436`

```python
@action(detail=False, methods=['post'])
def google_callback(self, request):
    # No state param validation
```

The Gmail connect flow (`gmail_callback`) correctly uses a signed state param to bind the OAuth flow to a specific user session. The Google login flow (`google_callback`) does not. An attacker who intercepts an auth code (via referrer leak or open redirect) can replay it.

**Fix:** Generate a signed state param in `google_connect`, store it in the session, and verify it in `google_callback` — same pattern used in `gmail_connect`/`gmail_callback`.

---

## HIGH

### 6. No rate limiting on authentication endpoints
**File:** `backend/claimchase/apps/users/views.py`

Login and signup endpoints have no throttling. Brute force and credential stuffing attacks are unrestricted.

**Fix:** Add DRF throttle classes:
```python
from rest_framework.throttling import AnonRateThrottle

class LoginRateThrottle(AnonRateThrottle):
    rate = '5/min'
```
Apply to login/signup actions via `throttle_classes`.

---

### 7. `AWS_DEFAULT_ACL = 'public-read'`
**File:** `backend/claimchase/settings/base.py:190`

```python
AWS_DEFAULT_ACL = 'public-read'
AWS_QUERYSTRING_AUTH = False
```

If AWS S3 is ever used as the file storage backend, all uploaded documents (medical records, insurance policies, claim documents) would be publicly accessible without authentication.

**Fix:**
```python
AWS_DEFAULT_ACL = None
AWS_QUERYSTRING_AUTH = True
AWS_S3_SIGNATURE_VERSION = 's3v4'
```

---

### 8. No file type or size validation on document uploads
**File:** `backend/claimchase/apps/grievance_core/views.py:247`

```python
file = request.FILES.get('file')
document_type = request.data.get('document_type', 'other')
# No MIME type whitelist, no extension check, no size limit
```

Users can upload any file type and size. Risks: storage abuse (DoS via large uploads), SVG files with embedded JavaScript, malicious file types.

**Fix:**
```python
ALLOWED_MIME_TYPES = {'application/pdf', 'image/jpeg', 'image/png', 'image/gif',
                       'application/msword',
                       'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB

if file.content_type not in ALLOWED_MIME_TYPES:
    return Response({'message': 'File type not allowed'}, status=400)
if file.size > MAX_FILE_SIZE:
    return Response({'message': 'File too large'}, status=400)
```

---

### 9. `gmail_email` not URL-encoded in redirect
**File:** `backend/claimchase/apps/users/views.py:343`

```python
return redirect(f"{frontend_url}/settings?gmail_connected=true&gmail_email={gmail_email}")
```

Email address is not URL-encoded. A `+`, `&`, or `#` character in an email address would break the redirect URL or leak params to a different query key.

**Fix:**
```python
from urllib.parse import urlencode
params = urlencode({'gmail_connected': 'true', 'gmail_email': gmail_email})
return redirect(f"{frontend_url}/settings?{params}")
```

---

## MEDIUM

### 10. `SameSite=Lax` on JWT cookies
**File:** `backend/claimchase/apps/users/cookie_auth.py:27`

`SameSite=Lax` allows cookies on top-level cross-site GET navigations. For a dedicated SPA, `Strict` is safer. Additionally, `clear_jwt_cookies()` does not pass `path`, `secure`, or `samesite` to `delete_cookie()` — in some browsers this fails to delete the cookie if those attributes differ from when it was set.

**Fix:**
```python
response.delete_cookie('access_token', path='/', samesite='Lax')
response.delete_cookie('refresh_token', path='/', samesite='Lax')
```

---

### 11. HSTS not configured in production
**File:** `backend/claimchase/settings/prod.py`

`SECURE_SSL_REDIRECT = False` with no `SECURE_HSTS_SECONDS`. Railway/Render handle SSL termination, but HSTS headers should still be forwarded to prevent protocol downgrade attacks on clients.

**Fix:**
```python
SECURE_HSTS_SECONDS = 31536000  # 1 year
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
```

---

### 12. `FRONTEND_URL` defined twice in `base.py`
**File:** `backend/claimchase/settings/base.py:176` and `:226`

```python
FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:3001')  # line 176
# ...
FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:5173')  # line 226
```

Second definition silently overwrites the first with a different default. `ALLOWED_DOCUMENT_ORIGINS` (line 179) uses the first value before it's overwritten, potentially leaving the wrong origin in the allowlist.

**Fix:** Remove the duplicate at line 176. Keep only the definition at line 226.

---

### 13. `user` object stored in `localStorage`
**File:** `frontend/src/services/client.ts:60`

```typescript
localStorage.removeItem('user')
```

`localStorage` is accessible to any JavaScript on the page (XSS-accessible). JWT tokens are correctly in httpOnly cookies, but user profile data in localStorage can be read/modified by XSS attacks.

**Fix:** Keep user state in memory (React context/Zustand) rather than localStorage.

---

### 14. Dead unreachable code in `get_message_details`
**File:** `backend/claimchase/apps/grievance_core/gmail_service.py:613`

```python
except Exception as e:
    error_msg = f"Error fetching message details: {e}"
    logger.error(error_msg)
    # return None  ← implicit
    return {  # ← UNREACHABLE (lines 615–626)
        'success': False,
        ...
    }
```

The method returns `None` on error instead of a dict. Any caller that does `result['success']` will raise `TypeError`. This is a silent bug.

**Fix:** Move the return dict outside the dead code block, or add an explicit `return None` and ensure all callers handle it.

---

### 15. Notification `limit` param not validated
**File:** `backend/claimchase/apps/grievance_core/views.py:1190`

```python
limit = int(request.query_params.get('limit', 20))
```

No `try/except` — crashes with `500` if `limit=abc`. Also no maximum cap — `limit=999999` forces a full table scan.

**Fix:**
```python
try:
    limit = min(int(request.query_params.get('limit', 20)), 100)
except (ValueError, TypeError):
    limit = 20
```

---

## Summary

| # | Severity | File | Fix Effort |
|---|----------|------|------------|
| 1 | Critical | `settings/base.py:251` | Low |
| 2 | Critical | `grievance_core/views.py:324` | Low |
| 3 | Critical | `grievance_core/views.py:1163` | Medium |
| 4 | Critical | `grievance_core/views.py:307,680,769,984` | Low |
| 5 | High | `users/views.py:436` | Medium |
| 6 | High | `users/views.py` | Low |
| 7 | High | `settings/base.py:190` | Low |
| 8 | High | `grievance_core/views.py:247` | Medium |
| 9 | High | `users/views.py:343` | Low |
| 10 | Medium | `users/cookie_auth.py:27` | Low |
| 11 | Medium | `settings/prod.py` | Low |
| 12 | Medium | `settings/base.py:176` | Low |
| 13 | Medium | `frontend/services/client.ts:60` | Medium |
| 14 | Medium | `gmail_service.py:613` | Low |
| 15 | Medium | `grievance_core/views.py:1190` | Low |
