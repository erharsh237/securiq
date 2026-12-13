const COMMON_META = {
  version: '1.0',
  status: 'Internal Governance Baseline — v1.0',
  effectiveDate: '2026-12-13',
  lastReviewed: '2026-12-13',
  owner: 'Securiq Engineering & Security Governance',
};

const makeIntPolicy = (id, title, summary, purpose, scope, provisions, related) => ({
  id,
  category: 'Category C — Internal Security Policies',
  slug: id.toLowerCase(),
  title,
  ...COMMON_META,
  summary,
  purpose,
  scope,
  definitions: [],
  sections: provisions,
  responsibilities: 'Securiq founders and engineering team are accountable for enforcing these controls across repositories and cloud accounts.',
  relatedPolicies: related,
  revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial internal governance policy.' }],
});

export const CATEGORY_C_POLICIES = [
  makeIntPolicy(
    'INT-01',
    'Information Security Policy',
    'Establishes overarching information security governance, objectives, and risk ownership across Securiq.',
    'To protect Securiq systems, customer metadata, and intellectual property through proportional, risk-based controls.',
    'Applies to all Securiq founders, engineers, contractors, repositories, and cloud infrastructure.',
    [
      { heading: '1. Security Governance', body: 'Security is overseen jointly by Securiq leadership (CEO & CTO). Policies are reviewed annually or upon major architectural changes.' },
      { heading: '2. Core Principles', body: 'Securiq enforces least privilege, zero static customer IAM keys, strict tenant isolation, and defense-in-depth HTTP headers (CSP, HSTS, X-Frame-Options: DENY).' },
    ],
    ['INT-02', 'INT-13', 'INT-14']
  ),
  makeIntPolicy(
    'INT-02',
    'Access Control & Identity Management Policy',
    'Governs authentication, least privilege, RBAC, MFA, and access revocation for internal systems.',
    'To prevent unauthorized access to source code, hosting accounts, and customer metadata.',
    'Applies to GitHub, Vercel, AWS, Supabase, and Formspree administrative accounts.',
    [
      { heading: '1. Least Privilege & MFA', body: 'All administrative accounts (GitHub, Vercel, AWS, Formspree) must enforce Multi-Factor Authentication (MFA) and role-based access limited to job function.' },
      { heading: '2. Access Reviews & Revocation', body: 'Access is reviewed quarterly and revoked immediately upon role change or offboarding.' },
    ],
    ['INT-01', 'INT-03', 'INT-10']
  ),
  makeIntPolicy(
    'INT-03',
    'Credential & Secrets Management Policy',
    'Defines rules for API tokens, environment variables, customer RoleArns, and ephemeral STS credentials.',
    'To eliminate hardcoded secrets and minimize credential exposure.',
    'Applies to all repositories, CI/CD pipelines, and scan workers.',
    [
      { heading: '1. Zero Hardcoded Secrets', body: 'Secrets, API keys, and private keys must never be committed to Git. Environment variables are managed strictly via hosting/runtime secret stores.' },
      { heading: '2. Customer STS Credentials', body: 'Customer AWS access uses sts.assume_role with server-generated UUIDv4 ExternalIds and DurationSeconds=900 kept strictly in worker memory.' },
    ],
    ['CUS-02', 'INT-02', 'INT-04']
  ),
  makeIntPolicy(
    'INT-04',
    'Encryption & Key Management Policy',
    'Establishes encryption at rest, TLS in transit, and key lifecycle controls.',
    'To protect data confidentiality across public web traffic and backend storage.',
    'Applies to all network endpoints, databases, and object stores.',
    [
      { heading: '1. Encryption in Transit', body: 'All public endpoints enforce HTTPS/TLS with Strict-Transport-Security (max-age=63072000; includeSubDomains; preload) configured in vercel.json.' },
      { heading: '2. Encryption at Rest', body: 'Production databases and backups use provider-managed AES-256 encryption at rest with restricted key access.' },
    ],
    ['INT-03', 'INT-14']
  ),
  makeIntPolicy(
    'INT-05',
    'Incident Response Plan',
    'Defines detection, triage, escalation, containment, recovery, and CERT-In / customer notification procedures.',
    'To ensure rapid, coordinated response to security incidents.',
    'Applies to all Securiq systems and team members.',
    [
      { heading: '1. Phases', body: 'Follows Preparation -> Detection & Triage -> Containment -> Eradication & Recovery -> Post-Incident Review.' },
      { heading: '2. Statutory Escalation', body: 'Confirmed reportable cyber incidents in India are escalated for CERT-In 6-hour reporting alongside customer notification per CUS-07.' },
    ],
    ['CUS-07', 'INT-07', 'INT-12']
  ),
  makeIntPolicy(
    'INT-06',
    'Backup & Disaster Recovery Policy',
    'Covers backup schedules, restoration verification, and retention alignment.',
    'To ensure recoverability of configuration and scan databases without retaining stale deleted data indefinitely.',
    'Applies to production databases and critical infrastructure configuration.',
    [
      { heading: '1. Automated Backups & Expiry', body: 'Production databases utilize automated daily encrypted backups with rolling expiry up to 30 days.' },
      { heading: '2. Restoration Testing', body: 'Backup restoration procedures are tested prior to general availability and periodically thereafter.' },
    ],
    ['CUS-04', 'INT-12']
  ),
  makeIntPolicy(
    'INT-07',
    'Logging & Monitoring Policy',
    'Defines audit trail capture, NTP clock sync, log access restriction, and 180-day retention.',
    'To maintain visibility into security events and satisfy CERT-In Directions (2022).',
    'Applies to production APIs, auth events, scan workers, and admin actions.',
    [
      { heading: '1. Security Audit Logs', body: 'Authentication events, RoleArn connections, scan runs, and administrative actions are logged with synchronized timestamps (NPL/NIC NTP alignment).' },
      { heading: '2. Retention & Protection', body: 'ICT security logs are protected against tampering and retained for at least 180 days in Indian jurisdiction for production services.' },
    ],
    ['CUS-04', 'INT-05']
  ),
  makeIntPolicy(
    'INT-08',
    'Vulnerability & Patch Management Policy',
    'Governs dependency scanning, vulnerability triage, remediation SLAs, and verification.',
    'To remediate software and infrastructure vulnerabilities promptly.',
    'Applies to frontend/backend dependencies, container images, and cloud infrastructure.',
    [
      { heading: '1. Prioritisation & Patching', body: 'Critical and high vulnerabilities in internet-facing dependencies or cloud services are prioritized for immediate patching and build verification.' },
      { heading: '2. Verification', body: 'All patches are verified via production build/test checks before deployment.' },
    ],
    ['CUS-08', 'INT-09', 'INT-15']
  ),
  makeIntPolicy(
    'INT-09',
    'Secure Software Development Policy',
    'Covers code review, dependency hygiene, CSP/security headers, and release controls.',
    'To embed security into every stage of Securiq’s SDLC.',
    'Applies to all code repositories (securiq and securiq-app).',
    [
      { heading: '1. SDLC Controls', body: 'Changes are tracked in Git with clear commit history, build verification, and strict Content-Security-Policy headers (vercel.json).' },
      { heading: '2. Input Validation', body: 'All form and API inputs undergo schema/format validation (e.g., Zod / server-side validation) before processing.' },
    ],
    ['INT-08', 'INT-15']
  ),
  makeIntPolicy(
    'INT-10',
    'Employee & Contractor Security Policy',
    'Establishes confidentiality, device security, acceptable use, and offboarding duties.',
    'To ensure personnel handle company and customer data securely.',
    'Applies to all founders, employees, and contractors.',
    [
      { heading: '1. Confidentiality & Devices', body: 'Personnel must use full-disk encryption, screen locks, and MFA-protected accounts, and maintain confidentiality of all non-public information.' },
      { heading: '2. Offboarding', body: 'All repository, cloud, and SaaS permissions are revoked immediately upon termination.' },
    ],
    ['INT-02', 'INT-13']
  ),
  makeIntPolicy(
    'INT-11',
    'Vendor Risk Management Policy',
    'Defines security assessment, contractual DPA requirements, and periodic review of subprocessors.',
    'To ensure third-party providers meet Securiq’s security and privacy standards.',
    'Applies to all subprocessors and SaaS vendors (Vercel, Formspree, Supabase, Stripe, etc.).',
    [
      { heading: '1. Pre-Onboarding Review', body: 'Vendors handling customer or personal data are assessed for encryption, access controls, and data transfer terms before integration.' },
      { heading: '2. Subprocessor Register', body: 'Approved subprocessors are documented publicly in CUS-05.' },
    ],
    ['CUS-05', 'CUS-09']
  ),
  makeIntPolicy(
    'INT-12',
    'Business Continuity Plan',
    'Outlines operational continuity priorities and recovery procedures during service disruptions.',
    'To minimize downtime and restore core scanning and trust-reporting functions quickly.',
    'Applies to Securiq’s core web, API, and worker infrastructure.',
    [
      { heading: '1. Continuity Priorities', body: 'Priority 1: Customer data integrity and IAM isolation; Priority 2: Core scanning API and dashboard; Priority 3: Marketing website and PDF export.' },
      { heading: '2. Failover & Communication', body: 'Static frontend hosting on Vercel provides edge redundancy; status updates are communicated to affected customers promptly.' },
    ],
    ['CUS-06', 'INT-05', 'INT-06']
  ),
  makeIntPolicy(
    'INT-13',
    'Data Classification & Handling Policy',
    'Defines Public, Internal, Confidential, and Restricted data classes and handling rules.',
    'To ensure sensitive tokens and customer metadata receive appropriate protection.',
    'Applies to all data created, stored, or transmitted by Securiq.',
    [
      { heading: '1. Classification Tiers', body: 'Public (marketing pages, docs); Internal (architecture plans, metrics); Confidential (customer emails, RoleArns, scan findings); Restricted (ephemeral STS tokens, auth secrets).' },
      { heading: '2. Handling Rules', body: 'Restricted STS tokens never touch persistent storage; Confidential data is encrypted and tenant-isolated.' },
    ],
    ['INT-01', 'INT-03', 'INT-04']
  ),
  makeIntPolicy(
    'INT-14',
    'Cloud Infrastructure Security Policy',
    'Governs cloud account hardening, tenant isolation, network security, and IAM posture.',
    'To ensure Securiq’s own cloud infrastructure meets or exceeds the Seed Top 10 standards it checks for customers.',
    'Applies to all Securiq cloud hosting and backend environments.',
    [
      { heading: '1. Hardening Baseline', body: 'Securiq enforces root/admin MFA, private database networking, default encryption at rest, and strict security group ingress rules.' },
      { heading: '2. Tenant Isolation', body: 'Customer organizations are strictly isolated via org_id foreign keys and server-side ExternalId validation.' },
    ],
    ['INT-01', 'INT-04', 'INT-15']
  ),
  makeIntPolicy(
    'INT-15',
    'Security Testing & Assessment Policy',
    'Defines internal security reviews, automated checks, and vulnerability testing cadence.',
    'To validate security controls continuously before and after production releases.',
    'Applies to securiq.co, securiq-app, and supporting cloud infrastructure.',
    [
      { heading: '1. Continuous & Pre-Release Testing', body: 'Security headers (CSP, HSTS), dependency audits, and access control checks are verified prior to major releases.' },
      { heading: '2. External Testing', body: 'Good-faith external research is welcomed under the Vulnerability Disclosure Policy (CUS-08).' },
    ],
    ['CUS-08', 'INT-08', 'INT-09']
  ),
];
