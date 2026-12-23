# Workspace Permissions Matrix

| Action / Endpoint | Owner | Admin | Member (Analyst / Viewer) |
|---|---|---|---|
| View Workspace Overview & Audit Logs (`GET /api/workspace/overview`) | Allowed | Allowed | Allowed |
| Update General Settings & Logo (`PATCH /api/workspace/general`) | Allowed | Allowed | `403` |
| Invite / Revoke Members (`POST/DELETE /api/workspace/invitations`) | Allowed | Allowed | `403` |
| Update Security Policy & Monitoring Prefs | Allowed | Allowed | `403` |
| Export Workspace Data (`GET /api/workspace/export`) | Allowed | Allowed | `403` |
| Transfer Ownership (`POST /api/workspace/transfer-ownership`) | Allowed | `403` | `403` |
| Delete Workspace (`DELETE /api/workspace`) | Allowed | `403` | `403` |
