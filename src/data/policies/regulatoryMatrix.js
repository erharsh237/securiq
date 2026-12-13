export const REGULATORY_MATRIX = [
  {
    jurisdiction: 'India — DPDP Act, 2023 & DPDP Rules, 2025',
    applicability: 'Likely Applicable (Primary Operating Jurisdiction)',
    timeline: 'DPBI active Nov 13, 2025; Consent Managers Nov 13, 2026; Core Data Fiduciary duties effective May 13, 2027.',
    obligations:
      'Itemized privacy notices (Rule 3), verifiable consent/legitimate uses for digital personal data, reasonable security safeguards, breach intimation to DPBI & affected Data Principals, and Grievance Officer contact.',
    securiqNotes:
      'Applies to website lead/contact forms, user account profiles, and Indian customer personnel data. B2B cloud configuration metadata without personal data is outside personal-data scope.',
    source: 'https://www.meity.gov.in/ (Official Gazette Notification, Nov 13, 2025)',
  },
  {
    jurisdiction: 'India — CERT-In Directions (No. 20(3)/2022) & IT Act, 2000 s.70B(6)',
    applicability: 'Applicable (Indian Service Provider / Body Corporate)',
    timeline: 'In force since June 27, 2022.',
    obligations:
      'Mandatory cyber incident reporting to CERT-In (incident@cert-in.org.in) within 6 hours of noticing/being notified; 180-day ICT log retention in India; NTP clock sync (NPL/NIC); designated Point of Contact.',
    securiqNotes:
      'Requires operational alignment in production backend hosting (logging in Indian jurisdiction and PoC designation) before general commercial launch.',
    source: 'https://www.cert-in.org.in/',
  },
  {
    jurisdiction: 'European Union — GDPR & ePrivacy Directive',
    applicability: 'Conditionally Applicable (When Serving EU Customers / Visitors)',
    timeline: 'In force.',
    obligations:
      'Lawful basis under Art. 6; Art. 13/14 transparency; Art. 28 Data Processing Agreement (CUS-01) when acting as Processor for EU customer workspaces; Chapter V transfer safeguards (SCCs); prior consent for non-essential analytics cookies.',
    securiqNotes:
      'Marketing site gates Google Analytics 4 behind explicit CookieConsent in production. Full Art. 28 DPA applies to customer-authorized scanning.',
    source: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj',
  },
  {
    jurisdiction: 'United Kingdom — UK GDPR, DPA 2018 & PECR',
    applicability: 'Conditionally Applicable (When Serving UK Customers / Visitors)',
    timeline: 'In force.',
    obligations:
      'Mirrors EU GDPR controller/processor duties, UK International Data Transfer Agreement (IDTA) / Addendum for restricted transfers from the UK, and PECR consent for non-essential cookies.',
    securiqNotes:
      'Addressed via CUS-01 (DPA) and CUS-09 (International Transfers Notice).',
    source: 'https://ico.org.uk/',
  },
  {
    jurisdiction: 'United States — CCPA / CPRA (California) & State Privacy Laws',
    applicability: 'Currently Below Statutory Thresholds (Contractual Service-Provider Alignment)',
    timeline: 'In force (CPPA inflation-adjusted threshold $26,625,000 gross revenue; 100k+ CA consumers/households; or 50%+ revenue from selling/sharing PI).',
    obligations:
      'Securiq does not sell or share personal information. If contracting with covered California businesses, Securiq acts as a Service Provider under written restrictions.',
    securiqNotes:
      'Monitored annually as revenue and customer volume grow.',
    source: 'https://cppa.ca.gov/',
  },
];

export const OPERATIONAL_INFORMATION_GAPS = [
  {
    area: 'Legal Entity & Registration',
    gap: 'Exact registered Indian corporate entity name, CIN/LLPIN, and registered office address are not yet published in the repository.',
    impact: 'Required for LEG-01, LEG-02, CUS-01 governing entity identification and DPDP Rule 3 notice.',
  },
  {
    area: 'Privacy & Grievance Officer / CERT-In PoC',
    gap: 'Named Grievance Officer (DPDP), Data Protection Contact, and designated CERT-In Point of Contact email/phone are pending.',
    impact: 'Currently routed through Securiq Contact/Security Team Formspree channels until dedicated mailboxes (e.g., privacy@securiq.co, security@securiq.co) are provisioned.',
  },
  {
    area: 'Production Backend & Database Region',
    gap: 'securiq-app backend/database (PostgreSQL/Supabase) and Redis/boto3 workers are currently scaffolded, not yet deployed in production.',
    impact: 'Exact primary DB region, backup retention schedule, and CERT-In 180-day Indian log localization must be finalized upon securiq-app deployment.',
  },
  {
    area: 'Stripe Billing Entity & Tax IDs',
    gap: 'Stripe merchant account, GSTIN, and automated subscription checkout are planned for Phase 3 of securiq-app.',
    impact: 'Refund & Cancellation Policy (LEG-06) reflects planned Seed/Scale tiers and manual early-access onboarding until Stripe is live.',
  },
];
