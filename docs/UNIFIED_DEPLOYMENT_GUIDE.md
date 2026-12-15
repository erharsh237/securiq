# Unified Deployment Guide

## 1. Marketing Website (`securiq.co`)
- **Root Directory:** `.` (repository root)
- **Build Command:** `npm run build:marketing` (outputs `dist/`)
- **Routing:** `vercel.json` at root handles SPA rewrites and CSP headers.

## 2. SaaS Dashboard (`app.securiq.co`)
- **Root Directory:** `apps/dashboard`
- **Build Command:** `npm run build` (outputs `apps/dashboard/dist/`)
- **Routing:** `apps/dashboard/vercel.json` handles SPA rewrites.
- **Env Vars:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL`, `VITE_MARKETING_URL=https://securiq.co`

## 3. Backend API (`api.securiq.co`)
- **Root Directory:** `backend`
- **Build Command:** `npm run build` (`tsc` -> `dist/`)
- **Start Command:** `npm start` (`node dist/app.js`)
- **CORS (`FRONTEND_URL`):** `https://securiq.co,https://app.securiq.co`
- **Supabase Auth Redirect URLs:** Add `https://app.securiq.co/**` and `http://localhost:5173/**`.
