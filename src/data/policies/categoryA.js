const COMMON_META = {
  version: '1.0',
  status: 'Active Draft — Pre-GA Operational Review',
  effectiveDate: '2026-12-13',
  lastReviewed: '2026-12-13',
  owner: 'Securiq Legal & Security Governance (India)',
};

export const CATEGORY_A_POLICIES = [
  {
    id: 'LEG-01',
    category: 'Category A — Public Legal Policies',
    slug: 'leg-01',
    aliasPath: '/privacy',
    title: 'Privacy Policy',
    ...COMMON_META,
    summary:
      'Explains how Securiq collects, uses, stores, shares, and protects personal data across securiq.co and the Securiq cloud security platform.',
    purpose:
      'To provide transparent notice to website visitors, early-access applicants, and customer personnel regarding personal data processing under Indian (DPDP Act 2023 / Rules 2025), EU/UK (GDPR / UK GDPR), and applicable international privacy laws.',
    scope:
      'Applies to public visitors on https://securiq.co, form submissions (Early Access, Contact, Security Team), and authorized users of the Securiq platform once onboarded.',
    definitions: [
      { term: 'Account Information', def: 'Name, business email, company name, and role submitted via early-access, contact, or account registration.' },
      { term: 'Cloud Configuration Data', def: 'Read-only AWS resource metadata, IAM policy summaries, security group rules, and scan findings.' },
      { term: 'Customer', def: 'The organization or business entity entering into an agreement with Securiq.' },
    ],
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'On the current public website (securiq.co), we collect only information you voluntarily submit through our Early Access, Contact Us, and Security Team forms (full name, business email, company name, subject, and message), plus local browser preferences (theme selection and cookie consent state) stored in localStorage. In production builds on securiq.co, consent-gated Google Analytics 4 (G-7WK5E5YY8B, with IP anonymization enabled) collects aggregate usage metrics only after you click Accept. For the Securiq platform (v1.0), authorized customer workspaces process account metadata, AWS RoleArn, server-generated ExternalId, JSONB cloud configuration snapshots, and Seed Top 10 scan findings. Securiq never collects static AWS IAM access keys.',
      },
      {
        heading: '2. Purposes & Legal Grounds',
        body: 'We process personal data to: (a) respond to early-access, support, and security inquiries; (b) provision read-only AWS posture scans and generate Securiq Scores and Buyer Security PDFs; (c) maintain platform security and prevent abuse; and (d) comply with Indian and applicable international legal obligations. Depending on jurisdiction, processing relies on contract performance, legitimate business interests, legal obligations, or explicit consent (such as optional analytics cookies).',
      },
      {
        heading: '3. Controller vs. Processor Roles',
        body: 'Securiq acts as a Data Fiduciary / Data Controller for website visitor data, marketing inquiries, and customer account administration. When scanning customer-authorized AWS accounts, Securiq processes configuration metadata on the Customer’s instructions as a Data Processor / Service Provider under the Data Processing Agreement (CUS-01).',
      },
      {
        heading: '4. Subprocessors, Transfers & Retention',
        body: 'Current website subprocessors include Vercel (static/edge hosting) and Formspree (form delivery). Consent-gated analytics uses Google Analytics 4 in production only. Payment processing uses Razorpay (where live merchant credentials are active; billing/card details are processed directly by Razorpay and never stored on Securiq servers). Planned platform subprocessors (Supabase/PostgreSQL, Slack webhooks) are documented in CUS-05. Data may be processed outside India (e.g., US/EU) subject to contractual safeguards (CUS-09). Retention rules are governed by CUS-04.',
      },
      {
        heading: '5. Your Rights & Grievance Redressal',
        body: 'Subject to applicable law (including DPDP Act 2023, GDPR, UK GDPR, and CCPA/CPRA), you may request access, correction, erasure, consent withdrawal, or grievance redressal via the Contact page (/company/contact). Operational entity details and dedicated Privacy/Grievance Officer contact mailboxes are tracked in our Operational Gaps register prior to general availability.',
      },
    ],
    responsibilities: 'Securiq leadership and engineering maintain this policy and review it at least annually or upon material architecture changes.',
    relatedPolicies: ['LEG-03', 'CUS-01', 'CUS-04', 'CUS-05', 'CUS-09'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial policy aligned with securiq.co codebase and v1.0 PRD.' }],
  },
  {
    id: 'LEG-02',
    category: 'Category A — Public Legal Policies',
    slug: 'leg-02',
    aliasPath: '/terms',
    title: 'Terms of Service',
    ...COMMON_META,
    summary:
      'Governs access to and use of the Securiq website, early-access program, and cloud security posture management services.',
    purpose: 'To establish clear contractual terms, customer obligations, authorization boundaries, and liability rules.',
    scope: 'Applies to all visitors, early-access participants, and business customers using Securiq.',
    definitions: [
      { term: 'Services', def: 'The securiq.co website, Securiq Score dashboard, read-only AWS scanning, Terraform/CLI snippets, and Buyer PDF export.' },
      { term: 'Authorised Account', def: 'An AWS account for which the Customer has deployed Securiq’s read-only CloudFormation IAM role.' },
    ],
    sections: [
      {
        heading: '1. Eligibility & Account Registration',
        body: 'Securiq is a B2B SaaS service intended for organizations and authorized business representatives. You must provide accurate business contact information and maintain the confidentiality of your workspace credentials.',
      },
      {
        heading: '2. Cloud Scanning Authorisation',
        body: 'You represent and warrant that you own or have explicit organizational authority to connect each AWS account to Securiq. Securiq performs read-only configuration assessments using SecurityAudit and ViewOnlyAccess IAM roles and never executes automated infrastructure mutations.',
      },
      {
        heading: '3. Permitted & Prohibited Use',
        body: 'You may use Securiq solely to assess and remediate your own authorized cloud environments and share Buyer Security Reports with prospective customers. All activities must comply with our Acceptable Use Policy (LEG-04).',
      },
      {
        heading: '4. Subscriptions, Regional Pricing, Suspension & Termination',
        body: 'Plan limits and regional pricing (INR, USD, GBP, EUR, CAD, AUD, AED, SGD) are published on /pricing. Display currencies are indicative of regional pricing; for Indian merchant settlement, international transactions presented in supported foreign currencies may be settled in INR by Razorpay according to merchant settlement terms. Applicable taxes (including Indian GST where required) are disclosed prior to checkout. Securiq may suspend access for AUP violations, non-payment, or security threats. Upon termination, you may revoke the AWS IAM role immediately in your AWS Console, and Securiq deletes stored workspace data per CUS-04.',
      },
      {
        heading: '5. Intellectual Property, Disclaimers & Governing Law',
        body: 'Securiq retains all rights to its platform, scoring logic, and UI. Customers retain all rights to their cloud configurations and data. Services are provided "as is" subject to LEG-05. Unless otherwise required by mandatory law, these Terms are governed by the laws of India, with courts in India having jurisdiction.',
      },
    ],
    responsibilities: 'Customers are responsible for IAM role permissions, remediation execution, and internal access control.',
    relatedPolicies: ['LEG-04', 'LEG-05', 'LEG-06', 'LEG-07', 'CUS-02'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial B2B Terms of Service.' }],
  },
  {
    id: 'LEG-03',
    category: 'Category A — Public Legal Policies',
    slug: 'leg-03',
    aliasPath: '/cookies',
    title: 'Cookie Policy',
    ...COMMON_META,
    summary:
      'Describes the exact cookies and browser localStorage keys used on securiq.co, including consent-gated Google Analytics 4.',
    purpose: 'To comply with EU/UK ePrivacy/PECR, GDPR, and DPDP transparency requirements.',
    scope: 'Applies to all visitors to https://securiq.co.',
    definitions: [
      { term: 'localStorage', def: 'Browser-side key-value storage used for essential UI preferences without server transmission.' },
    ],
    sections: [
      {
        heading: '1. Essential Browser Storage',
        body: 'Securiq uses browser localStorage for two strictly functional preferences: (a) "securiq-theme" to remember your Light/Dark mode selection; and (b) "securiq-cookie-consent" (when CookieConsent is active) to record your analytics consent choice.',
      },
      {
        heading: '2. Analytics Cookies (Consent-Gated Only)',
        body: 'Google Analytics 4 (Measurement ID: G-7WK5E5YY8B) is configured in src/lib/analytics.ts with IP anonymization enabled. It loads ONLY in Vercel production environments AND ONLY after explicit user consent. On local development, preview builds, or when declined, GA4 does not load and sets no _ga cookies.',
      },
      {
        heading: '3. Advertising & Third-Party Cookies',
        body: 'Securiq does NOT use advertising cookies, retargeting pixels, or cross-site ad trackers.',
      },
      {
        heading: '4. Managing & Withdrawing Consent',
        body: 'You may decline analytics cookies via the consent banner, clear site data in your browser settings, or block cookies globally. Withdrawing consent clears _ga cookies and sets window["ga-disable-G-7WK5E5YY8B"] = true.',
      },
    ],
    responsibilities: 'Engineering verifies before every release that no non-essential script loads prior to consent.',
    relatedPolicies: ['LEG-01', 'CUS-05'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Verified against analytics.ts and CookieConsent.tsx.' }],
  },
  {
    id: 'LEG-04',
    category: 'Category A — Public Legal Policies',
    slug: 'leg-04',
    aliasPath: '/aup',
    title: 'Acceptable Use Policy',
    ...COMMON_META,
    summary: 'Defines permitted platform usage and prohibited scanning, security, and abuse activities.',
    purpose: 'To protect Securiq infrastructure, third-party cloud providers, and customer environments from misuse.',
    scope: 'Applies to all users of securiq.co and the Securiq platform.',
    definitions: [],
    sections: [
      {
        heading: '1. Permitted Usage',
        body: 'You may use Securiq exclusively to assess AWS accounts that you own or are expressly authorized to audit, review remediation snippets, and generate Buyer Security Reports.',
      },
      {
        heading: '2. Prohibited Activities',
        body: 'You must not: (a) connect AWS accounts without authorization; (b) use Securiq to probe or attack third-party infrastructure; (c) attempt to bypass tenant isolation, rate limits, or authentication controls; (d) submit malicious payloads or automated spam through forms; or (e) reverse-engineer or resell the service without written permission.',
      },
      {
        heading: '3. Enforcement',
        body: 'Violations may result in immediate suspension or termination of access and, where required by law, reporting to relevant authorities.',
      },
    ],
    responsibilities: 'Customers must ensure all team members and contractors adhere to this policy.',
    relatedPolicies: ['LEG-02', 'CUS-02', 'CUS-08'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial Acceptable Use Policy.' }],
  },
  {
    id: 'LEG-05',
    category: 'Category A — Public Legal Policies',
    slug: 'leg-05',
    aliasPath: '/disclaimer',
    title: 'Disclaimer',
    ...COMMON_META,
    summary: 'Explains the technical limitations of automated AWS posture scanning, compliance scoring, and remediation snippets.',
    purpose: 'To prevent over-reliance on automated checks and clarify customer responsibility.',
    scope: 'Applies to all Securiq Scores, Seed Top 10 findings, Terraform/CLI snippets, and Buyer Security PDFs.',
    definitions: [],
    sections: [
      {
        heading: '1. Automated Assessment Limitations',
        body: 'Securiq evaluates specific AWS configuration checks (the Seed Top 10) at a point in time. Automated checks may produce false positives or false negatives and cannot detect application-layer vulnerabilities, social engineering, or unmonitored cloud services.',
      },
      {
        heading: '2. No Guarantee of Security or Compliance',
        body: 'A high Securiq Score or passing Seed Top 10 checks does not guarantee that your environment is immune to compromise or formally certified under SOC 2, ISO 27001, HIPAA, or PCI-DSS.',
      },
      {
        heading: '3. Remediation Responsibility',
        body: 'Generated Terraform HCL and AWS CLI snippets are provided as engineering guidance. You are solely responsible for reviewing, testing, and applying infrastructure changes in your environment.',
      },
    ],
    responsibilities: 'Customers must review all Terraform/CLI changes in staging or dry-run plans before production application.',
    relatedPolicies: ['LEG-02', 'CUS-03', 'PRODUCT-COMPLIANCE'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial Security & Compliance Disclaimer.' }],
  },
  {
    id: 'LEG-06',
    category: 'Category A — Public Legal Policies',
    slug: 'leg-06',
    aliasPath: '/refund-policy',
    title: 'Refund & Cancellation Policy',
    ...COMMON_META,
    summary: 'Outlines subscription cancellation, renewal, refund eligibility, and billing dispute terms for Free, Seed, and Scale plans.',
    purpose: 'To provide clear billing expectations aligned with Securiq’s pricing tiers.',
    scope: 'Applies to paid Seed and Scale subscriptions processed via Razorpay across supported regional currencies.',
    definitions: [],
    sections: [
      {
        heading: '1. Free Tier, Paid Plans & Currency Settlement',
        body: 'The Free tier requires no payment method. Paid plans (Seed and Scale, billed monthly or annually) are priced per region on /pricing and processed through Razorpay. Authoritative payable amounts are calculated strictly server-side. While checkout supports multi-currency presentation, standard Indian Razorpay merchant settlements convert supported foreign-currency payments into INR.',
      },
      {
        heading: '2. Cancellation, Auto-Renewal & International Billing',
        body: 'You may cancel your subscription at any time before the next billing cycle to stop future renewals. Access to paid features continues through the end of the current paid period. Where a region or payment method does not support automatic recurring card mandates, Securiq provides explicit one-time or invoice-based renewal rather than assuming automatic renewal.',
      },
      {
        heading: '3. Refund Eligibility & Disputes',
        body: 'Subscription fees are generally non-refundable for partial billing periods, except where required by applicable statutory consumer/business law or in the case of verified duplicate charges or billing errors. Verified refunds are issued back to the original payment method through Razorpay. Contact /company/contact within 14 days of a disputed charge.',
      },
    ],
    responsibilities: 'Billing inquiries and refund requests are handled via /company/contact.',
    relatedPolicies: ['LEG-02', 'CUS-04'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Aligned with v1.0 pricing tiers.' }],
  },
  {
    id: 'LEG-07',
    category: 'Category A — Public Legal Policies',
    slug: 'leg-07',
    aliasPath: '/ip-policy',
    title: 'Intellectual Property Policy',
    ...COMMON_META,
    summary: 'Defines ownership of Securiq software, branding, customer cloud data, and third-party open-source components.',
    purpose: 'To clarify intellectual property rights between Securiq and its customers.',
    scope: 'Applies to the securiq.co website, Securiq platform, documentation, and generated reports.',
    definitions: [],
    sections: [
      {
        heading: '1. Securiq Intellectual Property',
        body: 'All software, UI components, compliance rule mappings, scoring algorithms, documentation, and Securiq trademarks/logos are the exclusive property of Securiq.',
      },
      {
        heading: '2. Customer Data Ownership',
        body: 'Customers retain 100% ownership of their AWS configurations, RoleArns, scan results, and exported Buyer Security Summary PDFs.',
      },
      {
        heading: '3. Open-Source & Copyright Claims',
        body: 'Securiq utilizes open-source libraries (such as React, Vite, Framer Motion, and Lucide) under their respective licenses. Copyright or trademark notices may be submitted via /company/contact.',
      },
    ],
    responsibilities: 'Engineering maintains open-source license hygiene across dependencies.',
    relatedPolicies: ['LEG-02', 'INT-09'],
    revisionHistory: [{ version: '1.0', date: '2026-12-13', note: 'Initial Intellectual Property Policy.' }],
  },
];
