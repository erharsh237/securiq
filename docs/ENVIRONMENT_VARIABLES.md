# Environment Variables & Local Development

See root `.env.example` for the full list of variables across the three surfaces:
- **Marketing (`.env`):** `VITE_APP_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- **Dashboard (`apps/dashboard/.env`):** `VITE_API_BASE_URL`, `VITE_MARKETING_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- **Backend (`backend/.env`):** `PORT`, `FRONTEND_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SECURIQ_AWS_ACCOUNT_ID`, `AWS_REGION`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

Never expose `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, or AWS credentials in any `VITE_*` variable.

## Local Development Commands
```bash
npm run dev:marketing   # http://localhost:6001
npm run dev:dashboard   # http://localhost:5173
npm run dev:backend     # http://localhost:6002
npm run build:all       # Build marketing + dashboard + backend
npm run lint:dashboard  # Run oxlint on dashboard
```
