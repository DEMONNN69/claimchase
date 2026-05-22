# Cloudflare R2 Migration Guide

**Migrating from:** Cloudinary  
**Migrating to:** Cloudflare R2 (via `django-storages` + `boto3`)  
**Affected apps:** `grievance_core`, `consumer_disputes`

---

## Why R2?

| | Cloudinary | Cloudflare R2 |
|---|---|---|
| Egress cost | Paid | **Free** |
| Storage cost | Free tier limited | $0.015/GB/month |
| S3-compatible | No (proprietary SDK) | **Yes** (drop-in boto3) |
| Signed URLs | Requires paid plan | Built-in |
| CDN | Bundled | Cloudflare CDN (optional) |
| Vendor lock-in | High (CloudinaryField) | Low (standard FileField) |

---

## Overview of Changes

1. Create Cloudflare R2 bucket + API credentials
2. Install `django-storages[s3]` + `boto3`, remove `cloudinary` packages
3. Replace `CloudinaryField` → Django `FileField` in models (+ migration)
4. Replace `DEFAULT_FILE_STORAGE` in settings
5. Replace signals (delete from R2 on model delete)
6. Replace `file_url` property on models (generate presigned URLs)
7. Update `document_proxy` and `download_document` views (comments only)
8. Migrate existing files from Cloudinary to R2
9. Update `.env` files

---

## Step 1 — Create R2 Bucket

1. Log in to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Go to **R2 Object Storage** → **Create bucket**
3. Name: `claimchase-documents` (or any name)
4. Region: **Automatic** (Cloudflare picks nearest)
5. Go to **Manage R2 API Tokens** → **Create API Token**
   - Permissions: **Object Read & Write**
   - Scope: Specific bucket → `claimchase-documents`
6. Save these values:
   ```
   Account ID       → R2_ACCOUNT_ID
   Access Key ID    → R2_ACCESS_KEY_ID
   Secret Access Key → R2_SECRET_ACCESS_KEY
   Bucket Name      → R2_BUCKET_NAME
   ```
7. (Optional) Enable **Public Access** on the bucket if you want a public CDN URL.  
   If disabled (recommended for sensitive docs), all access goes through presigned URLs.

---

## Step 2 — Install Dependencies

```bash
# Add to requirements.txt
pip install django-storages[s3] boto3

# Remove Cloudinary packages
pip uninstall cloudinary django-cloudinary-storage
```

Update `requirements.txt`:
```diff
- cloudinary==1.44.1
- django-cloudinary-storage==0.3.0
+ boto3>=1.34.0
+ django-storages[s3]>=1.14.0
```

---

## Step 3 — Update Settings (`base.py`)

Remove all Cloudinary config. Add R2 config:

```python
# Remove these:
# CLOUDINARY_STORAGE = {...}
# import cloudinary
# cloudinary.config(...)
# DEFAULT_FILE_STORAGE = 'cloudinary_storage.storage.MediaCloudinaryStorage'

# Add these:
R2_ACCOUNT_ID = config('R2_ACCOUNT_ID', default='')
R2_ACCESS_KEY_ID = config('R2_ACCESS_KEY_ID', default='')
R2_SECRET_ACCESS_KEY = config('R2_SECRET_ACCESS_KEY', default='')
R2_BUCKET_NAME = config('R2_BUCKET_NAME', default='claimchase-documents')
R2_CUSTOM_DOMAIN = config('R2_CUSTOM_DOMAIN', default='')  # Optional: your-bucket.your-domain.com

# R2 endpoint format: https://<account_id>.r2.cloudflarestorage.com
AWS_S3_ENDPOINT_URL = f'https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com'
AWS_ACCESS_KEY_ID = R2_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY = R2_SECRET_ACCESS_KEY
AWS_STORAGE_BUCKET_NAME = R2_BUCKET_NAME
AWS_S3_REGION_NAME = 'auto'  # R2 uses 'auto'
AWS_DEFAULT_ACL = None         # R2 does not use ACLs
AWS_QUERYSTRING_AUTH = True    # Use presigned URLs (recommended)
AWS_S3_SIGNATURE_VERSION = 's3v4'
AWS_S3_FILE_OVERWRITE = False
AWS_S3_OBJECT_PARAMETERS = {
    'CacheControl': 'max-age=86400',
}

# Presigned URL expiry (seconds) — adjust per use case
AWS_QUERYSTRING_EXPIRE = 900  # 15 minutes (matches DocumentAccessToken.TOKEN_EXPIRY)

DEFAULT_FILE_STORAGE = 'storages.backends.s3boto3.S3Boto3Storage'
```

Remove from `INSTALLED_APPS`:
```diff
- 'cloudinary_storage',
- 'cloudinary',
```

---

## Step 4 — Update Models

### `grievance_core/models.py` — `Document.file`

```python
# Before
from cloudinary.models import CloudinaryField

file = CloudinaryField(
    'document',
    resource_type='raw',
    folder='claimchase/documents',
    use_filename=True,
    unique_filename=True,
    help_text="File upload to Cloudinary"
)

# After
from django.db import models

file = models.FileField(
    upload_to='claimchase/documents/',
    help_text="File upload to R2"
)
```

Update `file_url` property:
```python
@property
def file_url(self) -> str:
    """Return a presigned URL for accessing the file (valid 15 minutes)."""
    if self.file:
        try:
            return self.file.url  # django-storages generates presigned URL automatically
        except Exception as e:
            import logging
            logging.getLogger(__name__).warning(f"Failed to generate presigned URL: {e}")
    return ''
```

### `consumer_disputes/models.py` — `DisputeDocument.file` and `Entity.logo`

Same pattern as above:
```python
# DisputeDocument.file
file = models.FileField(
    upload_to='consumer_disputes/documents/',
    help_text="File upload to R2"
)

# Entity.logo
logo = models.ImageField(upload_to='consumer_disputes/logos/', blank=True, null=True)
```

Update `file_url` property same as grievance_core.

---

## Step 5 — Create Migration

```bash
python manage.py makemigrations grievance_core consumer_disputes
python manage.py migrate
```

> **Note:** The migration changes the DB column type from `CloudinaryField` (a `CharField` under the hood) to `FileField` (also a `CharField`). Existing URL strings stored in the DB will remain — they'll just point to Cloudinary until you run the data migration in Step 8.

---

## Step 6 — Replace Signals

### `grievance_core/signals.py`

```python
"""
Signals for grievance_core app.
Handles R2 file cleanup on document deletion.
"""
import logging
from django.db.models.signals import pre_delete
from django.dispatch import receiver
from .models import Document

logger = logging.getLogger(__name__)


@receiver(pre_delete, sender=Document)
def delete_document_from_r2(sender, instance, **kwargs):
    """Delete the file from R2 when Document is deleted."""
    if instance.file:
        try:
            storage = instance.file.storage
            name = instance.file.name
            if storage.exists(name):
                storage.delete(name)
                logger.info(f"Deleted R2 file: {name}")
        except Exception as e:
            logger.error(f"Failed to delete R2 file for Document {instance.pk}: {e}")
```

Apply same pattern to `consumer_disputes/signals.py`.

---

## Step 7 — View Changes

No code changes needed in `views.py`. The `document_proxy` and `download_document` endpoints call `document.file.url` which will now return a presigned R2 URL instead of a Cloudinary URL. The redirect/proxy logic stays identical.

Update comments referencing "Cloudinary" if desired (cosmetic only).

---

## Step 8 — Migrate Existing Files (Data Migration)

Run this **one-time** management command after deploying the new settings:

```python
# backend/claimchase/apps/grievance_core/management/commands/migrate_files_to_r2.py

import requests
from django.core.management.base import BaseCommand
from django.core.files.base import ContentFile
from claimchase.apps.grievance_core.models import Document
from claimchase.apps.consumer_disputes.models import DisputeDocument


class Command(BaseCommand):
    help = 'Migrate existing Cloudinary files to Cloudflare R2'

    def handle(self, *args, **options):
        self._migrate_queryset(Document.objects.all(), 'claimchase/documents/')
        self._migrate_queryset(DisputeDocument.objects.all(), 'consumer_disputes/documents/')

    def _migrate_queryset(self, qs, prefix):
        for doc in qs.iterator():
            if not doc.file:
                continue

            old_url = doc.file.url

            # Skip if already on R2 (URL won't start with res.cloudinary.com)
            if 'cloudinary.com' not in old_url:
                self.stdout.write(f'  SKIP (already migrated): {doc.pk}')
                continue

            try:
                response = requests.get(old_url, timeout=30)
                response.raise_for_status()

                # Build new filename preserving the original name
                filename = f"{prefix}{doc.file_name}"

                # Save to R2 via django-storages
                doc.file.save(filename, ContentFile(response.content), save=True)

                self.stdout.write(self.style.SUCCESS(f'  OK: {doc.pk} → {filename}'))

            except Exception as e:
                self.stdout.write(self.style.ERROR(f'  FAIL: {doc.pk} — {e}'))
```

Run:
```bash
python manage.py migrate_files_to_r2
```

After verifying all files are on R2, you can delete the Cloudinary account.

---

## Step 9 — Environment Variables

### `.env` (development)
```diff
- CLOUDINARY_CLOUD_NAME=your_cloud_name
- CLOUDINARY_API_KEY=your_api_key
- CLOUDINARY_API_SECRET=your_api_secret

+ R2_ACCOUNT_ID=your_cloudflare_account_id
+ R2_ACCESS_KEY_ID=your_r2_access_key
+ R2_SECRET_ACCESS_KEY=your_r2_secret_key
+ R2_BUCKET_NAME=claimchase-documents
+ R2_CUSTOM_DOMAIN=           # leave empty unless you set up a custom domain
```

Same changes for `.env.production` and Railway/Render environment variable dashboard.

---

## Step 10 — Optional: Public CDN Domain

If you want files served via a fast public CDN URL (instead of presigned private URLs):

1. In R2 dashboard → bucket → **Settings** → **Custom Domains** → add your domain (e.g., `assets.amicusclaims.ai`)
2. In settings:
   ```python
   AWS_S3_CUSTOM_DOMAIN = config('R2_CUSTOM_DOMAIN', default='')
   AWS_QUERYSTRING_AUTH = False  # URLs are public, no signing needed
   ```
3. **Warning:** Public URLs mean anyone with the URL can access the file without auth. Only use this for non-sensitive assets (logos, public docs). For medical records and insurance documents, keep `AWS_QUERYSTRING_AUTH = True`.

---

## Rollback Plan

If R2 has issues after deployment:

1. Re-add `cloudinary`, `django-cloudinary-storage` to `requirements.txt`
2. Revert `DEFAULT_FILE_STORAGE` in settings
3. Re-add Cloudinary env vars
4. Redeploy — existing DB records still point to Cloudinary URLs

Files are not deleted from Cloudinary until you explicitly remove them, so rollback is safe.

---

## Checklist

- [ ] R2 bucket created with correct permissions
- [ ] API token created (Object Read & Write, scoped to bucket)
- [ ] `django-storages[s3]` + `boto3` added to requirements
- [ ] `cloudinary` + `django-cloudinary-storage` removed from requirements
- [ ] `base.py` settings updated (R2 config, `DEFAULT_FILE_STORAGE`)
- [ ] `CloudinaryField` replaced with `FileField` in both models
- [ ] `file_url` property updated in both models
- [ ] Signals rewritten for R2 deletion
- [ ] Django migrations created and applied
- [ ] Env vars updated (dev + prod)
- [ ] `migrate_files_to_r2` management command run
- [ ] File access tested (upload, download, delete)
- [ ] Old Cloudinary credentials removed from all envs
