# Securiq Environment Requirements

## Render (`backend/`)
- `NODE_ENV=production`
- `FRONTEND_URL=https://app.securiq.co`
- `DASHBOARD_URL=https://app.securiq.co`
- `APP_PUBLIC_URL=https://securiq.co`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `SECURIQ_AWS_ACCOUNT_ID` (real 12-digit Securiq AWS account ID)
- `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (IAM user with `sts:AssumeRole` on `arn:aws:iam::*:role/Securiq*`)
- `SECURIQ_EVENT_INGESTION_SECRET`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SUPPORT_EMAIL`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (shared rate limiting)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

## Vercel — Marketing / API (`testing-98349829348.securiq.co` & `securiq.co`)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `REPLY_TO_EMAIL`, `DASHBOARD_URL`
- `OWNER_CONSOLE_ADMIN_EMAILS`, `ADMIN_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- Optional: `GITHUB_BACKUP_TOKEN` (fine-grained PAT, Actions R/W)

## Vercel — Dashboard (`app.securiq.co` -> `apps/dashboard`)
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MARKETING_URL`, `VITE_API_BASE_URL`

## Vercel — Admin Console (`ops.securiq.co` -> `apps/admin-console`)
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
