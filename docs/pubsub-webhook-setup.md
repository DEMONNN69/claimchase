# Gmail Pub/Sub Webhook Authentication Setup

## How it works

Google sends a signed JWT in every push notification:
```
Authorization: Bearer <JWT signed by Google>
```
The backend verifies this JWT using Google's public keys.  
Two env vars control the verification:

| Variable | What it is |
|----------|-----------|
| `PUBSUB_AUDIENCE` | The exact URL Google pushes to (your webhook endpoint) |
| `PUBSUB_SERVICE_ACCOUNT_EMAIL` | The service account Google uses to sign the JWT |

---

## Step 1 — Create a Service Account

1. Go to [Google Cloud Console](https://console.cloud.google.com) → your project
2. **IAM & Admin** → **Service Accounts** → **Create Service Account**
3. Name: `claimchase-pubsub-invoker` (or any name)
4. Click **Done** — no roles needed at this stage
5. Copy the service account email — looks like:
   ```
   claimchase-pubsub-invoker@YOUR_PROJECT_ID.iam.gserviceaccount.com
   ```
   This is your `PUBSUB_SERVICE_ACCOUNT_EMAIL`.

---

## Step 2 — Grant the Service Account permission to invoke your endpoint

For Railway / Render (public HTTPS endpoints) — no extra IAM needed.  
Google just uses the SA to sign the JWT; your backend verifies the signature.

---

## Step 3 — Create / Update the Pub/Sub Subscription

When you call `GmailWatchService.start_watch()`, Gmail creates a Pub/Sub topic.
You need a **push subscription** pointing to your webhook URL.

### In Google Cloud Console

1. Go to **Pub/Sub** → **Subscriptions** → find your Gmail watch subscription  
   (or create one pointing to topic `projects/YOUR_PROJECT/topics/YOUR_TOPIC`)
2. Set **Delivery type** to **Push**
3. **Endpoint URL**:
   ```
   https://yourdomain.com/webhooks/gmail/
   ```
   This exact URL is your `PUBSUB_AUDIENCE`.
4. Enable **Authentication**:
   - Check **Enable authentication**
   - **Service account**: select `claimchase-pubsub-invoker@YOUR_PROJECT_ID.iam.gserviceaccount.com`
   - **Audience**: paste the same webhook URL:
     ```
     https://yourdomain.com/webhooks/gmail/
     ```
5. Save the subscription.

### Via gcloud CLI (alternative)

```bash
gcloud pubsub subscriptions create gmail-push-sub \
  --topic=projects/YOUR_PROJECT_ID/topics/YOUR_TOPIC_NAME \
  --push-endpoint=https://yourdomain.com/webhooks/gmail/ \
  --push-auth-service-account=claimchase-pubsub-invoker@YOUR_PROJECT_ID.iam.gserviceaccount.com \
  --push-auth-token-audience=https://yourdomain.com/webhooks/gmail/
```

---

## Step 4 — Grant Pub/Sub permission to use the Service Account

Google's Pub/Sub service agent needs `iam.serviceAccountTokenCreator` on your SA:

```bash
# Get your project number first
gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)"

# Grant the role
gcloud iam service-accounts add-iam-policy-binding \
  claimchase-pubsub-invoker@YOUR_PROJECT_ID.iam.gserviceaccount.com \
  --member="serviceAccount:service-YOUR_PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountTokenCreator"
```

---

## Step 5 — Set environment variables

In your `.env` (local) or Railway/Render dashboard (production):

```env
PUBSUB_AUDIENCE=https://yourdomain.com/webhooks/gmail/
PUBSUB_SERVICE_ACCOUNT_EMAIL=claimchase-pubsub-invoker@YOUR_PROJECT_ID.iam.gserviceaccount.com
```

> **Important:** `PUBSUB_AUDIENCE` must be the **exact** URL — same scheme, domain, path, no trailing slash difference.  
> If your endpoint is `https://api.amicusclaims.ai/webhooks/gmail/` use that exactly.

---

## Step 6 — Local development

`DEBUG=True` skips JWT verification entirely (no real Pub/Sub in dev).  
To test locally with real Pub/Sub, use [ngrok](https://ngrok.com):

```bash
ngrok http 8000
# copy the https URL, e.g. https://abc123.ngrok.io

# Set locally:
PUBSUB_AUDIENCE=https://abc123.ngrok.io/webhooks/gmail/
DEBUG=False  # must be False to trigger verification
```

Update the Pub/Sub subscription endpoint to the ngrok URL temporarily.

---

## Verification checklist

- [ ] Service account created and email copied
- [ ] Pub/Sub subscription set to **Push** with authentication enabled
- [ ] Subscription audience matches webhook URL exactly
- [ ] `service-PROJECT_NUMBER@gcp-sa-pubsub.iam.gserviceaccount.com` has `serviceAccountTokenCreator` on your SA
- [ ] `PUBSUB_AUDIENCE` env var set in prod
- [ ] `PUBSUB_SERVICE_ACCOUNT_EMAIL` env var set in prod
- [ ] Deployed — check logs for `"Pub/Sub token verification failed"` on first push

---

## How to find YOUR_PROJECT_ID and topic name

```bash
# Project ID
gcloud config get-value project

# List Pub/Sub topics (Gmail watch creates one automatically)
gcloud pubsub topics list
```

Gmail watch topic format is usually:
```
projects/YOUR_PROJECT_ID/topics/gmail-watch
```
Check what `GmailWatchService.start_watch()` passes as `topicName` in your `gmail_service.py`.
