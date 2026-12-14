export const ROUTE_SEO_META = {
  home: {
    path: '/',
    title: 'Securiq — AWS Security Posture Management for Startups',
    description:
      'Automate AWS security checks, identify vulnerabilities, map findings to SOC 2 and CIS controls, and prepare buyer-ready security reports with Securiq.',
  },
  'product-overview': {
    path: '/product',
    title: 'Platform Overview | Securiq',
    description:
      'Explore how Securiq connects to AWS via read-only CloudFormation, scores your Seed Top 10 controls, and generates Terraform HCL & AWS CLI fixes.',
  },
  'product-cloud-security': {
    path: '/product/cloud-security',
    title: 'Cloud Security | Securiq',
    description:
      'Agentless, read-only AWS cloud security visibility across IAM, S3, EC2, RDS, and CloudTrail using short-lived STS sessions.',
  },
  'product-security-scanning': {
    path: '/product/security-scanning',
    title: 'Security Scanning | Securiq',
    description:
      'Parallel multi-region AWS scanning for the Seed Top 10 checks with weighted severity scoring and 1-click Verify Fix re-scans.',
  },
  'product-risk-management': {
    path: '/product/risk-management',
    title: 'Risk Management | Securiq',
    description:
      'Group AWS security findings into Critical Blockers, Compliance Gaps, and Passing Controls with resource-specific remediation snippets.',
  },
  'product-compliance': {
    path: '/product/compliance',
    title: 'Compliance & SOC 2 Readiness | Securiq',
    description:
      'Map AWS posture findings to SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0, and export a 2-page Buyer Security PDF.',
  },
  'product-integrations': {
    path: '/product/integrations',
    title: 'Integrations | Securiq',
    description:
      'Connect AWS via 1-click CloudFormation IAM roles, receive Slack CRITICAL regression alerts, and remediate with Terraform HCL & AWS CLI.',
  },
  'solutions-startups': {
    path: '/solutions/startups',
    title: 'AWS Security for Startups | Securiq',
    description:
      'Built for seed-stage SaaS startups (2-25 employees) to pass enterprise vendor security reviews without $10k+/yr compliance tools.',
  },
  'solutions-growing': {
    path: '/solutions/growing-businesses',
    title: 'Solutions for Growing Businesses | Securiq',
    description:
      'Monitor multiple AWS accounts with daily scheduled scans, Slack regression alerts, and audit-ready security summaries.',
  },
  'solutions-security-teams': {
    path: '/solutions/security-teams',
    title: 'For Security Teams | Securiq',
    description:
      'Zero-trust read-only IAM role posture with ExternalId isolation, SOC 2 / CIS v7.1.0 mapping, and buyer-ready PDF reporting.',
  },
  'solutions-engineering-teams': {
    path: '/solutions/engineering-teams',
    title: 'For Engineering Teams | Securiq',
    description:
      'Skip AWS Security Hub alert fatigue with copy-paste Terraform HCL and AWS CLI remediation snippets and 1-click Verify Fix.',
  },
  'resources-blog': {
    path: '/resources/blog',
    title: 'Blog | Securiq',
    description:
      'Technical guides and briefings on AWS CSPM, read-only IAM architecture, CIS AWS v7.1.0, and SOC 2 readiness for seed-stage startups.',
  },
  'resources-editorial-policy': {
    path: '/resources/editorial-policy',
    title: 'Editorial Policy | Securiq',
    description:
      'How Securiq researches, fact-checks, reviews, and updates technical cybersecurity and AWS compliance content.',
  },
  'resources-documentation': {
    path: '/resources/documentation',
    title: 'Documentation | Securiq',
    description:
      'Complete Securiq documentation: CloudFormation read-only IAM onboarding, 900s STS AssumeRole scanning, and Seed Top 10 checks.',
  },
  'resources-guides': {
    path: '/resources/guides',
    title: 'Security Guides | Securiq',
    description:
      'Practical guides on cloud security fundamentals, misconfiguration prevention, SOC 2 readiness, and AWS infrastructure hardening.',
  },
  'resources-checklists': {
    path: '/resources/checklists',
    title: 'Security Checklists | Securiq',
    description:
      'Interactive AWS, startup, infrastructure, and SOC 2 preparation checklists with progress tracking and downloadable Markdown exports.',
  },
  faq: {
    path: '/faq',
    title: 'Frequently Asked Questions | Securiq',
    description:
      'Answers on Securiq read-only CloudFormation onboarding, Seed Top 10 checks, SOC 2 & CIS v7.1.0 compliance, and pricing.',
  },
  'company-about': {
    path: '/company/about',
    title: 'About Securiq | Securiq',
    description:
      'Learn why Securiq was built to help seed-stage SaaS founders and CTOs pass enterprise vendor security reviews.',
  },
  'company-team': {
    path: '/company/team',
    title: 'Our Team | Securiq',
    description:
      'Meet the founders and engineers building Securiq.',
  },
  'company-security': {
    path: '/company/security',
    title: 'Security & Trust | Securiq',
    description:
      'How Securiq protects your AWS account metadata using read-only IAM roles, server-locked ExternalIds, and short-lived STS tokens.',
  },
  'company-contact': {
    path: '/company/contact',
    title: 'Contact Us | Securiq',
    description:
      'Contact the Securiq team for product questions, early access onboarding, or vendor security review support.',
  },
  'company-careers': {
    path: '/company/careers',
    title: 'Careers | Securiq',
    description:
      'Explore working philosophy and current hiring status at Securiq.',
  },
  pricing: {
    path: '/pricing',
    title: 'Pricing | Securiq',
    description:
      'Start free with 1 AWS account and your 0-100 Securiq Score. Upgrade to Seed ($149/mo) or Scale ($399/mo) as you grow.',
  },
  'app-connect': {
    path: '/connect',
    title: 'Connect AWS | Securiq',
    description: 'Connect your AWS account read-only via 1-click CloudFormation and ExternalId.',
  },
  'app-dashboard': {
    path: '/dashboard',
    title: 'Security Dashboard | Securiq',
    description: 'Inspect your 0-100 Securiq Score, Critical Blockers, and Terraform/CLI remediation.',
  },
  'app-report': {
    path: '/report',
    title: 'Buyer Security Summary | Securiq',
    description: 'Export your unbranded 2-page Buyer Security Summary PDF and manage Trust Links.',
  },
  'legal-center': {
    path: '/legal',
    title: 'Legal & Governance Centre | Securiq',
    description:
      'Access all 31 Securiq legal, privacy, customer contractual, and internal security governance policies.',
  },
  '404': {
    path: '/404',
    title: '404 Page Not Found | Securiq',
    description: 'The requested page does not exist.',
  },
};

const PATH_TO_VIEW = {
  '': 'home',
  '/': 'home',
  '/product': 'product-overview',
  '/product/cloud-security': 'product-cloud-security',
  '/product/security-scanning': 'product-security-scanning',
  '/product/risk-management': 'product-risk-management',
  '/product/compliance': 'product-compliance',
  '/product/integrations': 'product-integrations',
  '/solutions/startups': 'solutions-startups',
  '/solutions/growing-businesses': 'solutions-growing',
  '/solutions/security-teams': 'solutions-security-teams',
  '/solutions/engineering-teams': 'solutions-engineering-teams',
  '/resources/blog': 'resources-blog',
  '/resources/editorial-policy': 'resources-editorial-policy',
  '/resources/documentation': 'resources-documentation',
  '/docs': 'resources-documentation',
  '/resources/guides': 'resources-guides',
  '/resources/checklists': 'resources-checklists',
  '/faq': 'faq',
  '/company/about': 'company-about',
  '/about': 'company-about',
  '/company/team': 'company-team',
  '/team': 'company-team',
  '/company/security': 'company-security',
  '/security': 'company-security',
  '/company/contact': 'company-contact',
  '/contact': 'company-contact',
  '/company/careers': 'company-careers',
  '/careers': 'company-careers',
  '/pricing': 'pricing',
  '/legal': 'legal-center',
  '/connect': 'app-connect',
  '/dashboard': 'app-dashboard',
  '/report': 'app-report',
  '/500': '500',
  '/empty': 'empty',
  '/loading': 'loading',
  '/restricted': 'restricted',
};

const LEGAL_ALIAS_SLUGS = {
  '/privacy': 'leg-01',
  '/terms': 'leg-02',
  '/cookies': 'leg-03',
  '/aup': 'leg-04',
  '/disclaimer': 'leg-05',
  '/refund-policy': 'leg-06',
  '/ip-policy': 'leg-07',
  '/dpa': 'cus-01',
  '/subprocessors': 'cus-05',
  '/sla': 'cus-06',
  '/disclosure': 'cus-08',
  '/data-residency': 'cus-09',
};

export function resolveRouteFromPath(pathname) {
  const clean = pathname.toLowerCase().replace(/\/$/, '') || '/';
  if (clean.startsWith('/resources/blog/')) {
    const slug = clean.replace('/resources/blog/', '');
    if (slug) {
      return { view: 'resources-blog-post', slug };
    }
  }
  if (clean.startsWith('/legal/')) {
    const slug = clean.replace('/legal/', '');
    if (slug) {
      return { view: 'legal-document', slug };
    }
  }
  if (clean.startsWith('/trust/')) {
    const slug = clean.replace('/trust/', '');
    if (slug) {
      return { view: 'app-trust-public', slug };
    }
  }
  if (LEGAL_ALIAS_SLUGS[clean]) {
    return { view: 'legal-document', slug: LEGAL_ALIAS_SLUGS[clean] };
  }
  return { view: PATH_TO_VIEW[clean] || '404', slug: null };
}

export function getCanonicalForView(view, slug = null) {
  if (view === 'resources-blog-post' && slug) {
    return `https://securiq.co/resources/blog/${slug}`;
  }
  if (view === 'legal-document' && slug) {
    return `https://securiq.co/legal/${slug}`;
  }
  const meta = ROUTE_SEO_META[view];
  return `https://securiq.co${meta ? meta.path : '/'}`;
}
