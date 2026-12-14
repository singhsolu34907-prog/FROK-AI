# FORK AI

Select text and press Alt+Shift+F. Three Groq suggestions cost one generation. Regenerate and mode changes each start a new generation. Automatic selections are opt-in. Exclude sensitive sites in Settings.

## Local setup

1. In backend, use Python 3.11, install requirements.txt and copy .env.example to .env. Set DATABASE_URL to a TLS Postgres connection with a URL-encoded password and set GROQ_API_KEY. Run migrations/0002_accounts.sql once on Supabase. The API uses a private schema, username/password accounts, salted scrypt hashes and hashed 30-day session tokens. It does not use Supabase Auth.
2. Run python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 from backend. On Windows Start-Groq.cmd starts the configured server.
3. In extension run npm ci and npm run build. Load extension/dist unpacked in Chrome. Open Settings and create a username with a password of 10 or more characters. Save the password securely. There is no password recovery yet.
4. The Next.js site runs separately from the repository root with npm ci and npm run dev.

## Deployment

Deploy backend on an HTTPS ASGI host with the backend directory as working directory and environment variables from the example supplied through a secret manager. Use a least-privilege database role with access only to the private schema. Set VITE_API_URL in the build process environment to the deployed API origin before building the extension. Without it the extension connects to local port 8000. Publish only the files inside extension/dist. The website needs no database credentials.

Before public launch, rotate shared credentials, configure rate limiting at the gateway, restrict CORS to the published extension ID and address automated account creation. Quotas apply per account. Selected content goes to Groq. The API stores account, session, daily counts and subscription metadata, without storing text history.

## Billing

Free accounts receive five successful generations per day at midnight IST. A transaction on the daily counter serializes concurrent free requests. A provider error rolls back the increment. Paid accounts skip this cap while the paid period is valid. Rate limits still apply.

Configure Razorpay Subscriptions with a monthly INR 99 plan (9900 paise). Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_PLAN_ID and RAZORPAY_WEBHOOK_SECRET on the server. Send subscription.charged, subscription.completed and subscription.cancelled events to /api/v1/billing/webhook. Test with test keys first. Checkout requests up to 120 monthly cycles. Pro requires a signed captured payment event for the matching plan, account subscription, currency and amount. Cancellation stops renewal at cycle end. Access expires at the last verified paid-through date. Verify checkout, renewal, failed payment, cancellation and refund handling before accepting real payments. Refunds and disputes need manual reconciliation.

## Verification

Run python -m pytest in backend. In extension run npm run typecheck, npm test and npm run build. At the root run npm run build.
