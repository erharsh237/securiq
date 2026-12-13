const COMMON_META = {
  version: '1.0',
  status: 'Draft — Contractual & Customer Governance',
  effectiveDate: '2026-12-13',
  lastReviewed: '2026-12-13',
  owner: 'Securiq Legal & Security Operations',
};

export const CATEGORY_B_POLICIES = [
  {
    id: 'CUS-01',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-01',
    aliasPath: '/dpa',
    title: 'Data Processing Agreement (DPA)',
    ...COMMON_META,
    summary:
      'Governs Securiq’s processing of Customer personal data under GDPR Article 28, UK GDPR, and India DPDP principles.',
    purpose: 'To establish binding processor obligations, security measures, subprocessor controls, and transfer safeguards.',
    scope: 'Applies whenever Securiq processes personal data on behalf of a Customer in connection with the Securiq platform.',
    definitions: [
      { term: 'Controller / Data Fiduciary', def: 'The Customer determining the purposes and means of personal data processing.' },
      { term: 'Processor', def: 'Securiq, processing Customer data solely on documented Customer instructions.' },
    ],
    sections: [
      {
        heading: '1. Subject Matter, Duration & Data Categories',
        body: 'Processing covers Customer workspace user accounts (business emails, names, role assignments) and authorized AWS configuration snapshots for the duration of the Customer subscription.',
      },
      {
        heading: '2. Processor Instructions & Confidentiality (GDPR Art. 28)',
        body: 'Securiq processes personal data solely on documented instructions from the Customer, ensures personnel with access are bound by confidentiality, and assists the Customer with data subject requests and breach notifications.',
      },
      {
        heading: '3. Security Measures & Subprocessors',
        body: 'Securiq implements technical and organizational safeguards including read-only IAM Role assumption (DurationSeconds=900), server-side ExternalId isolation, TLS encryption in transit, and strict tenant scoping. Billing and payment metadata processed via Razorpay is governed by Razorpay’s PCI-DSS compliant infrastructure; Securiq does not store raw card numbers. Authorized subprocessors are listed in CUS-05.',
      },
      {
        heading: '4. International Transfers, Audits & Deletion',
        body: 'Cross-border transfers rely on Standard Contractual Clauses (EU SCCs) / UK IDTA where required (CUS-09). Upon termination, Securiq deletes or returns Customer data per CUS-04.',
      },
    ],
    responsibilities: 'Customers act as Controller/Data Fiduciary for workspace users; Securiq acts as Processor.',
    relatedPolicies: ['LEG-01', 'CUS-04', 'CUS-05', 'CUS-07', 'CUS-09'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial GDPR Art. 28 & DPDP-aligned DPA.' }],
  },
  {
    id: 'CUS-02',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-02',
    title: 'Cloud Scanning Authorization Policy',
    ...COMMON_META,
    summary:
      'Defines explicit customer authorization, read-only IAM role scope, ExternalId binding, and immediate revocation controls.',
    purpose: 'To ensure every AWS scan is explicitly authorized, least-privilege, and revocable by the Customer at any time.',
    scope: 'Applies to all AWS accounts connected to Securiq.',
    definitions: [],
    sections: [
      {
        heading: '1. Explicit Authorization & Read-Only Scope',
        body: 'Scanning begins only after the Customer deploys Securiq’s CloudFormation stack in their AWS account and submits the resulting RoleArn. The IAM Role attaches strictly AWS-managed SecurityAudit and ViewOnlyAccess policies with an sts:ExternalId condition generated server-side.',
      },
      {
        heading: '2. Ephemeral STS Credentials & Scan Frequency',
        body: 'Workers call sts.assume_role with DurationSeconds=900 (credentials remain in memory only) and scan only enabled regions. Scans run manually (Free/on-demand) or daily (Seed/Scale).',
      },
      {
        heading: '3. Instant Revocation',
        body: 'The Customer may revoke authorization instantaneously by deleting the CloudFormation stack or removing the IAM Role in AWS IAM.',
      },
    ],
    responsibilities: 'Customers must only connect AWS accounts they own or are authorized to assess.',
    relatedPolicies: ['LEG-02', 'LEG-04', 'CUS-03', 'INT-03'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Aligned with v1.0 CloudFormation ExternalId workflow.' }],
  },
  {
    id: 'CUS-03',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-03',
    title: 'Customer Responsibility Policy',
    ...COMMON_META,
    summary: 'Clarifies shared security responsibilities between Securiq and the Customer.',
    purpose: 'To prevent ambiguity over IAM governance, infrastructure remediation, and regulatory compliance.',
    scope: 'Applies to all Customer organizations and workspace administrators.',
    definitions: [],
    sections: [
      {
        heading: '1. AWS Ownership & IAM Permissions',
        body: 'Customers retain full ownership of their AWS accounts, Terraform state, and IAM policies. Customers must not grant Securiq write permissions or share static IAM keys.',
      },
      {
        heading: '2. Remediation & Verification',
        body: 'Customers are responsible for reviewing, testing, and applying Terraform HCL or AWS CLI remediation snippets in their own environments and verifying production behavior.',
      },
      {
        heading: '3. Workspace Access & Incident Cooperation',
        body: 'Customers must manage user access within their Securiq organization, protect OAuth login credentials, and cooperate on any security incident affecting shared workflows.',
      },
    ],
    responsibilities: 'Customer CTOs/administrators oversee internal user access and remediation sign-off.',
    relatedPolicies: ['LEG-05', 'CUS-02', 'CUS-07'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial Shared Responsibility Policy.' }],
  },
  {
    id: 'CUS-04',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-04',
    title: 'Data Retention & Deletion Policy',
    ...COMMON_META,
    summary:
      'Specifies retention periods and deletion mechanics for account info, STS tokens, scan configs, audit logs, and backups.',
    purpose: 'To enforce data minimization while satisfying operational and Indian CERT-In log retention rules.',
    scope: 'Applies to all data processed by securiq.co and the Securiq platform.',
    definitions: [],
    sections: [
      {
        heading: '1. Ephemeral Cloud Credentials',
        body: 'STS temporary session credentials (DurationSeconds=900) exist strictly in worker RAM and are never written to disk or database (0-second persistent retention).',
      },
      {
        heading: '2. Account, Scan & Billing Records',
        body: 'Active workspace account data, RoleArns, scan_runs, and findings are retained while the account is active and deleted within 30 days of verified deletion request (subject to backup expiry cycles of up to 30 days). Billing and tax records are retained as required by applicable Indian tax/accounting law.',
      },
      {
        heading: '3. Security & ICT Audit Logs',
        body: 'In accordance with CERT-In Directions (2022), relevant ICT system security logs are maintained for a rolling 180-day period upon production platform launch.',
      },
    ],
    responsibilities: 'Engineering enforces automated expiry and deletion workflows across primary DBs and backups.',
    relatedPolicies: ['LEG-01', 'CUS-01', 'INT-06', 'INT-07'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Separated active DB, STS RAM, backups, and CERT-In 180-day logs.' }],
  },
  {
    id: 'CUS-05',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-05',
    aliasPath: '/subprocessors',
    title: 'Subprocessors & Third-Party Services Policy',
    ...COMMON_META,
    summary: 'Lists verified third-party providers currently active on securiq.co and planned platform subprocessors.',
    purpose: 'To maintain full subprocessor transparency for customer vendor security reviews.',
    scope: 'Applies to all third-party services processing visitor or customer data.',
    definitions: [],
    sections: [
      {
        heading: '1. Active Website Subprocessors (securiq.co)',
        body: 'Vercel Inc. (Global edge/static hosting of marketing site, US/Global); Formspree Inc. (Form submission delivery for Early Access, Contact, and Security Team forms, US); Google LLC (Google Analytics 4, consent-gated in production only with IP anonymization, US/Global). Note: Sentry (ingest.de.sentry.io, EU) is present in src/lib/sentry.ts and CSP headers but is not initialized in the active main.jsx entrypoint.',
      },
      {
        heading: '2. Payment & Planned Platform Subprocessors',
        body: 'Payment processing uses Razorpay Software Private Limited (India, order creation, signature verification, and webhook-driven billing events). Upon general availability of securiq-app, planned infrastructure subprocessors include Supabase / PostgreSQL (database & auth) and customer-configured Slack Incoming Webhooks (outbound CRITICAL regression alerts).',
      },
      {
        heading: '3. Change Notification',
        body: 'Securiq will update this register prior to onboarding new subprocessors that process Customer personal data.',
      },
    ],
    responsibilities: 'Vendor Risk owner reviews subprocessor security posture before onboarding.',
    relatedPolicies: ['LEG-01', 'CUS-01', 'CUS-09', 'INT-11'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Verified against active securiq.co codebase.' }],
  },
  {
    id: 'CUS-06',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-06',
    aliasPath: '/sla',
    title: 'Service Level Agreement (Draft)',
    ...COMMON_META,
    summary: 'Draft availability, scheduled maintenance, support channels, and incident communication commitments.',
    purpose: 'To set clear operational expectations for early-access and paid customers without fabricating unverified uptime metrics.',
    scope: 'Applies to commercial Securiq platform subscriptions upon GA launch.',
    definitions: [],
    sections: [
      {
        heading: '1. Availability & Pre-GA Status',
        body: 'Securiq is currently in Private Early Access / v1.0 buildout. Formal percentage uptime SLAs and service credit schedules are not yet active during Early Access and will be finalized for Seed/Scale commercial agreements.',
      },
      {
        heading: '2. Scheduled Maintenance & Exclusions',
        body: 'Planned maintenance windows will be communicated in advance where practicable. Force majeure, AWS API outages, and customer misconfigurations are excluded from availability calculations.',
      },
      {
        heading: '3. Support Channels',
        body: 'Support and incident inquiries are handled via /company/contact and the Security Team modal.',
      },
    ],
    responsibilities: 'Engineering monitors service health and communicates planned maintenance.',
    relatedPolicies: ['LEG-02', 'CUS-07', 'INT-12'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Honest draft SLA with no fabricated uptime %.' }],
  },
  {
    id: 'CUS-07',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-07',
    title: 'Security Incident Notification Policy',
    ...COMMON_META,
    summary: 'Outlines detection, triage, customer breach notification, and CERT-In / regulatory reporting commitments.',
    purpose: 'To ensure timely, accurate communication if a security incident affects Securiq or Customer data.',
    scope: 'Applies to confirmed security incidents impacting Securiq systems or Customer data.',
    definitions: [],
    sections: [
      {
        heading: '1. Detection, Containment & Evidence Preservation',
        body: 'Upon detecting an anomaly, engineering isolates affected systems, preserves forensic logs, and assesses whether Customer data or RoleArns were exposed.',
      },
      {
        heading: '2. Customer & Regulatory Notification',
        body: 'Securiq notifies affected Customers without undue delay upon confirming a security breach affecting their data. Under Indian law (CERT-In Directions, 2022), reportable cyber incidents must be reported to CERT-In within 6 hours; under GDPR/DPDP, applicable supervisory authority/DPBI timelines (e.g., 72 hours under GDPR Art. 33) are followed where applicable.',
      },
      {
        heading: '3. Post-Incident Review',
        body: 'Every confirmed incident undergoes root-cause analysis and remediation verification.',
      },
    ],
    responsibilities: 'Securiq Incident Lead coordinates containment, customer comms, and statutory reporting.',
    relatedPolicies: ['CUS-01', 'INT-05', 'INT-07'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Aligned with CERT-In 6h and GDPR 72h frameworks.' }],
  },
  {
    id: 'CUS-08',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-08',
    aliasPath: '/disclosure',
    title: 'Vulnerability Disclosure Policy',
    ...COMMON_META,
    summary: 'Defines responsible vulnerability reporting channels, authorized testing scope, and prohibited activities.',
    purpose: 'To encourage good-faith security research while protecting Securiq and its customers.',
    scope: 'Applies to security researchers testing https://securiq.co.',
    definitions: [],
    sections: [
      {
        heading: '1. Reporting Channel',
        body: 'Report suspected vulnerabilities via the Security Team form on /company/security (which routes directly to Securiq Security Operations) with reproduction steps and impact details.',
      },
      {
        heading: '2. Authorised vs. Prohibited Testing',
        body: 'Only non-destructive testing of securiq.co in good faith is permitted. Automated volumetric DoS/DDoS, social engineering/phishing of team members, accessing third-party customer data, or testing third-party providers (Vercel/Formspree) is strictly prohibited.',
      },
      {
        heading: '3. Triage & Coordinated Disclosure',
        body: 'We acknowledge valid reports promptly, investigate and remediate confirmed issues, and ask researchers to allow reasonable time for remediation before public disclosure.',
      },
    ],
    responsibilities: 'Security Team triages incoming reports and coordinates patches.',
    relatedPolicies: ['LEG-04', 'INT-08', 'INT-15'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial Vulnerability Disclosure Policy.' }],
  },
  {
    id: 'CUS-09',
    category: 'Category B — Customer & Contractual Policies',
    slug: 'cus-09',
    aliasPath: '/data-residency',
    title: 'Data Residency & International Transfers Notice',
    ...COMMON_META,
    summary: 'Explains hosting locations, cross-border data flows, and transfer safeguards for Indian and international customers.',
    purpose: 'To provide accurate transparency on where data is processed without overclaiming single-country localization.',
    scope: 'Applies to securiq.co and the Securiq platform.',
    definitions: [],
    sections: [
      {
        heading: '1. Current Processing Locations',
        body: 'Securiq is operated from India. The public website (securiq.co) is served globally via Vercel’s edge CDN, and form submissions are processed by Formspree (US). Consent-gated GA4 analytics is processed by Google (US/Global). Accordingly, data does not remain exclusively within India.',
      },
      {
        heading: '2. Platform Hosting & Cross-Border Safeguards',
        body: 'For international transfers from the EU/UK, Securiq relies on Standard Contractual Clauses (SCCs), UK IDTA/Addendum, and vendor technical safeguards (TLS, strict access control). Under India’s DPDP Act, transfers are permitted except to jurisdictions restricted by the Central Government.',
      },
    ],
    responsibilities: 'Legal & Engineering maintain accurate subprocessor location disclosures.',
    relatedPolicies: ['LEG-01', 'CUS-01', 'CUS-05'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Accurately discloses global Vercel/Formspree processing.' }],
  },
];
