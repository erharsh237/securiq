# Securiq Unified Architecture

```text
securiq/
├── src/                  # Marketing website (securiq.co) - React 19 + Vite 8 + Tailwind CSS 4
├── public/               # Marketing static assets, robots.txt, sitemap.xml
├── apps/
│   └── dashboard/        # SaaS dashboard (app.securiq.co) - React 19 + Vite 8 + Three.js
├── backend/              # Express + TypeScript API (AWS SDK v3, Supabase, Razorpay)
│   └── supabase/         # PostgreSQL schema & RLS migrations
├── docs/                 # Architecture, audit, deployment, and compliance docs
├── .env.example          # Consolidated environment variable reference
└── package.json          # Unified root scripts (dev:*, build:*, lint:dashboard)
```

## Domain & Integration Boundaries
- **Marketing (`securiq.co`)**: Static/SPA frontend linking Free/Seed/Scale flows to `app.securiq.co` (or `http://localhost:5173` in dev) and Early Access modal in production.
- **Dashboard (`app.securiq.co`)**: Authenticates users with Supabase Auth (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and communicates with the Express backend via `apps/dashboard/src/api/client.ts` (`VITE_API_BASE_URL`) with Bearer token + `x-org-id` tenant isolation and 15s request timeout.
- **Backend API**: Enforces Supabase JWT verification, organization membership checks, read-only AWS STS `AssumeRole` (`ExternalId`, 900s TTL), Seed Top 10 deterministic checks, and Razorpay webhook verification.
