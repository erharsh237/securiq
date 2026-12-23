# Securiq Legal Readiness Summary

## Product & Marketing Accuracy
- **Discontinued Free Plan Removed:** Marketing pricing, JSON-LD `SoftwareApplication.offers`, comparison tables, billing page, and backend entitlements consistently reflect only **Seed (`$149/mo`, 3 AWS accounts, manual scans)** and **Scale (`$399/mo`, 5 AWS accounts, automated monitoring, notifications, API, webhooks)** with **7-day free trials**.
- **Environment-Appropriate CTAs:** Production builds display `"Get early access"` opening the Early Access modal; DEV displays inline 7-day trial activation forms.
- **No Misleading Claims:**
  - Does not claim SOC 2 certification — explicitly states findings map to SOC 2 Trust Services Criteria and CIS AWS v7.1.0.
  - Does not claim "unlimited AWS accounts" on Scale — explicitly states **up to 5 AWS accounts**.
  - Does not claim Seed includes continuous monitoring or automatic alerts.
  - Does not silently auto-charge after the 7-day trial.

## Jurisdiction & Counsel Review Checklist
Evaluate with qualified legal counsel before public paid launch:
- India **DPDP Act, 2023** & applicable rules (privacy notice, grievance redressal officer details, breach notification timelines).
- Indian **e-commerce / consumer protection rules** (entity name, address, refund/cancellation terms, GST invoicing).
- **GDPR / UK GDPR / CCPA** applicability based on target customer geographies and DPA availability with Supabase, Resend, Razorpay, and AWS.
- Third-party open-source license notices preserved inside `node_modules` / Vite build output.
