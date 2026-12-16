# Securiq Platform Architecture

- **Provider Abstraction:** `backend/src/providers/core/CloudProviderAdapter.ts` defines the multi-cloud contract (`validateConnection`, `discoverInventory`, `evaluateSecurity`, `normalizeEvent`), implemented first by `backend/src/providers/aws/awsAdapter.ts`.
- **Inventory & Relationship Graph:** `backend/src/inventory/assetRepository.ts` persists normalized `cloud_assets` and `asset_relationships`.
- **Continuous Monitoring:** `backend/src/monitoring/eventIngestion.ts` (EventBridge idempotency + targeted evaluation) + `backend/src/monitoring/monitoringOrchestrator.ts` (persistent 24h reconciliation loop + honest health statuses).
- **Detection & Intelligence:** `backend/src/security/detection/lifecycle.ts` + `backend/src/security/investigations/investigationEngine.ts` + `backend/src/intelligence/aiProvider.ts`.
- **Operations Workspace:** `apps/dashboard/src/pages/` (`Dashboard.tsx`, `AssetsPage.tsx`, `MonitoringPage.tsx`, `ActivityPage.tsx`, `OnboardingPage.tsx`, `ReportPage.tsx`).
