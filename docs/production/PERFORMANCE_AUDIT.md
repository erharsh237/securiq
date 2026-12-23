# Securiq Performance Audit

## 1. Observed Local Load Benchmark (`edge_load_regression.test.mjs`)
- **Test Scenario:** 200 concurrent HTTP requests to `GET /health` against local Express server.
- **Results (2026-12-23T17:44:18Z):**
  - **Errors:** `0` (0% error rate)
  - **Throughput:** `1139` req/sec
  - **Latency:** `p50 = 123.8 ms`, `p95 = 137.2 ms`, `p99 = 137.4 ms`

## 2. Bundle Sizes (Production Vite Builds)
- **Marketing (`dist/`):** `vite build` completed in `~1.05s`–`1.62s`.
- **Dashboard (`apps/dashboard/dist/`):** `vite build` completed in `~886ms`–`982ms`. Note: `vendor-three` chunk is `515.60 kB` (gzip `127.97 kB`), above Vite's 500 kB advisory warning; Three.js is already isolated to its own vendor chunk.
- **Admin Console (`apps/admin-console/dist/`):** `vite build` completed in `~1.31s`–`1.62s`.

## 3. Safeguards & Known Bottlenecks
- Request payload capped at `256kb` (`express.json({ limit: '256kb' })`).
- Rate limits: `apiLimiter` (120 req/min) and `expensiveOpLimiter` (12 req/min on `/api/scan`, `/api/website-audit/scan`, `/api/website-audit/free-scan`, `/api/trials/activate`).
- Live Supabase DB query latency and large-findings pagination under production traffic should be monitored once live traffic begins.
