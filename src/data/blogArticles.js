export const BLOG_ARTICLES = [
  {
    slug: 'seed-top-10-aws-checks-for-enterprise-reviews',
    title: 'The Seed Top 10 AWS Checks Enterprise Buyers Actually Verify',
    category: 'AWS Security',
    readingTime: '4 min read',
    author: 'Securiq Engineering',
    coverImage: '/blog/seed-top-10.jpg',
    featured: true,
    excerpt:
      'Why seed-stage SaaS startups do not need 400 Security Hub alerts—and the 10 IAM, S3, EC2, RDS, and CloudTrail controls that unblock vendor security reviews.',
    sections: [
      {
        heading: 'Why Alert Fatigue Stalls Small Engineering Teams',
        body: 'When a 10-person startup enables AWS Security Hub, it is immediately flooded with hundreds of low-impact findings. Without a dedicated security engineer, teams ignore the dashboard entirely—leaving critical exposures like public RDS snapshots or missing root MFA unresolved.',
      },
      {
        heading: 'The 10 Controls That Matter Most',
        body: 'Across SOC 2 Trust Services Criteria and CIS AWS Foundations Benchmark v7.1.0, enterprise security questionnaires consistently focus on ten baseline controls: root MFA and zero root keys (IAM-01), admin MFA (IAM-02), 90-day key rotation (IAM-03), S3 Block Public Access (S3-01), S3 default encryption (S3-02), restricted SSH/RDP/DB security groups (EC2-01), EBS default encryption (EC2-02), private RDS instances (RDS-01), RDS backups and encryption (RDS-02), and multi-region CloudTrail logging (LOG-01).',
      },
      {
        heading: 'Verify Fixes in Code',
        body: 'Instead of clicking around the AWS Console, applying fixes in Terraform HCL keeps your infrastructure reproducible. Securiq pairs each failing check with resource-specific HCL and AWS CLI snippets and a 1-click Verify Fix re-scan.',
      },
    ],
  },
  {
    slug: 'zero-static-keys-aws-cloudformation-externalid',
    title: 'Why Read-Only AWS CSPM Should Never Ask for Static IAM Keys',
    category: 'Infrastructure',
    readingTime: '3 min read',
    author: 'Securiq Engineering',
    coverImage: '/blog/sts-assumerole.jpg',
    featured: false,
    excerpt:
      'How server-generated UUIDv4 ExternalIds, CloudFormation Quick-Create stacks, and 900-second STS sessions eliminate credential sprawl.',
    sections: [
      {
        heading: 'The Risk of Long-Lived IAM Access Keys',
        body: 'Sharing static IAM access keys with third-party SaaS tools creates permanent credential risk. If a key leaks, attackers gain persistent access until manual rotation.',
      },
      {
        heading: 'How STS AssumeRole + ExternalId Solves It',
        body: 'Securiq generates a unique server-side UUIDv4 ExternalId per organization and embeds it in a 1-click AWS CloudFormation template. The created IAM role attaches only AWS-managed SecurityAudit and ViewOnlyAccess policies. Scan workers assume the role for 900 seconds in memory only.',
      },
    ],
  },
  {
    slug: 'cis-aws-v7-1-0-vs-security-hub-v5',
    title: 'CIS AWS Foundations Benchmark v7.1.0 vs. Older v5.0.0 Rulesets',
    category: 'Compliance',
    readingTime: '4 min read',
    author: 'Securiq Engineering',
    coverImage: '/blog/cis-soc2.jpg',
    featured: false,
    excerpt:
      'What changed in CIS AWS v7.1.0 and how mapping findings directly to SOC 2 Trust Services Criteria speeds up pre-audit prep.',
    sections: [
      {
        heading: 'Keeping Up With Current Cloud Benchmarks',
        body: 'Many default cloud scanners still evaluate against CIS AWS v5.0.0 or v1.4.0. Aligning your baseline checks to CIS AWS v7.1.0 alongside SOC 2 CC6 and CC7 controls ensures your pre-audit evidence reflects current guidance.',
      },
      {
        heading: 'Turning Technical Posture Into Buyer-Ready Proof',
        body: 'Enterprise procurement teams rarely want raw JSON dumps. Exporting an unbranded 2-page Buyer Security Summary PDF gives buyers a clear 0-100 posture score and control status without a $10k+/yr compliance suite.',
      },
    ],
  },
  {
    slug: 'terraform-hcl-remediation-for-s3-and-ec2',
    title: 'Hardening S3 Block Public Access and EC2 Security Groups in Terraform',
    category: 'AWS Security',
    readingTime: '3 min read',
    author: 'Securiq Engineering',
    coverImage: '/blog/terraform-hcl.jpg',
    featured: false,
    excerpt:
      'Practical Terraform HCL patterns to resolve S3-01 public access and EC2-01 open port findings without breaking production traffic.',
    sections: [
      {
        heading: 'Locking Down S3 Buckets Cleanly',
        body: 'Every private application bucket should enforce aws_s3_bucket_public_access_block with block_public_acls, block_public_policy, ignore_public_acls, and restrict_public_buckets set to true.',
      },
      {
        heading: 'Eliminating 0.0.0.0/0 on Admin & Database Ports',
        body: 'Ports 22 (SSH), 3389 (RDP), 5432 (PostgreSQL), and 3306 (MySQL) should never be exposed to 0.0.0.0/0. Replace open ingress rules with VPC CIDR blocks or AWS Systems Manager Session Manager.',
      },
    ],
  },
  {
    slug: 'rds-encryption-and-private-subnets-aws',
    title: 'Securing AWS RDS: Private Subnets, Automated Backups, and Encryption at Rest',
    category: 'AWS Security',
    readingTime: '5 min read',
    author: 'Securiq Engineering',
    coverImage: '/blog/rds-security.jpg',
    featured: false,
    excerpt:
      'How to eliminate public RDS endpoints (RDS-01), enable KMS encryption on existing unencrypted instances, and satisfy SOC 2 CC6.6 and A1.2.',
    sections: [
      {
        heading: 'Why PubliclyAccessible = true Is a Deal-Breaker',
        body: 'In early AWS setups, engineers often toggle PubliclyAccessible to true on RDS PostgreSQL or MySQL instances so local machines can connect during development. Even with a restrictive security group, exposing a production database to a public IPv4 address fails SOC 2 CC6.6 network boundary checks and raises immediate red flags in enterprise vendor reviews.',
      },
      {
        heading: 'Migrating to Private Subnets Without Breaking Developer Access',
        body: 'Place RDS DB subnet groups strictly in private VPC subnets with no route to an Internet Gateway, and set publicly_accessible = false in Terraform. For ad-hoc debugging or migrations, route developers through AWS Systems Manager Session Manager port forwarding or a tightly scoped WireGuard/Tailscale Bastion inside the VPC.',
      },
      {
        heading: 'Enabling Encryption at Rest and Automated Backups (RDS-02)',
        body: 'AWS does not allow toggling storage_encrypted = true in place on an existing unencrypted RDS instance. To remediate RDS-02 cleanly: take a manual DB snapshot, copy the snapshot with KMS encryption enabled, restore a new encrypted instance from that snapshot, and cut over your application connection string. Pair this with backup_retention_period >= 7 days to satisfy SOC 2 A1.2 availability controls.',
      },
    ],
  },
  {
    slug: 'multi-region-cloudtrail-logging-soc2-cc7',
    title: 'Why Single-Region CloudTrail Leaves Blind Spots in Your SOC 2 CC7 Audit',
    category: 'Compliance',
    readingTime: '4 min read',
    author: 'Securiq Engineering',
    coverImage: '/blog/cloudtrail-logging.jpg',
    featured: false,
    excerpt:
      'Attackers rarely stay in us-east-1. Here is how multi-region CloudTrail logging, S3 log validation, and LOG-01 close audit trail gaps.',
    sections: [
      {
        heading: 'The Single-Region Blind Spot',
        body: 'Many teams deploy workloads exclusively in us-east-1 or ap-south-1 and configure a single-region CloudTrail trail—or rely solely on the default 90-day Event History console view. If compromised credentials spin up GPU instances or create IAM backdoors in an unused region like eu-north-1, a single-region trail records nothing.',
      },
      {
        heading: 'Configuring Multi-Region Trails With Log File Validation',
        body: 'Under CIS AWS Foundations Benchmark v7.1.0 and SOC 2 CC7.2, your primary trail must set is_multi_region_trail = true, include_global_service_events = true, and enable_log_file_validation = true. Writing logs to a dedicated S3 bucket with Block Public Access and SSE-KMS encryption ensures auditors can verify log integrity.',
      },
      {
        heading: 'Verifying Continuous Delivery',
        body: 'A trail that exists in Terraform is only useful if IsLogging is actively true and S3 delivery has not broken due to a bucket policy change. Securiq check LOG-01 inspects active trail status across regions and flags gaps before an auditor or buyer asks for log evidence.',
      },
    ],
  },
  {
    slug: 'passing-enterprise-security-questionnaires-without-vanta',
    title: 'How Seed-Stage SaaS Founders Pass Enterprise Security Reviews in Under a Week',
    category: 'Compliance',
    readingTime: '5 min read',
    author: 'Securiq Engineering',
    coverImage: '/blog/enterprise-review.jpg',
    featured: false,
    excerpt:
      'You do not need a $10k+/yr compliance platform to win your first enterprise customer. Focus on verifiable AWS posture and a 2-page Buyer Security Summary.',
    sections: [
      {
        heading: 'What Enterprise Security Teams Actually Look For',
        body: 'When a Fortune 500 or mid-market buyer evaluates a 5-to-20-person SaaS vendor, they want proof of basic cloud hygiene: MFA on root and admin IAM accounts, encrypted storage and databases, no public S3 buckets or open SSH/DB ports, and active audit logging. They rarely expect a full Type II SOC 2 report at seed stage—they want evidence that critical risks are closed.',
      },
      {
        heading: 'Fixing Blockers With Reproducible Terraform & CLI Snippets',
        body: 'Instead of spending weeks triaging hundreds of low-priority informational alerts, start by resolving Critical Blockers in the Seed Top 10. Applying resource-specific Terraform HCL patches keeps your AWS state under version control and prevents regressions on the next deploy.',
      },
      {
        heading: 'Delivering a Buyer-Ready Security Summary',
        body: 'Once your critical checks pass, package your 0-100 Securiq Score, SOC 2 Trust Services Criteria mapping, and CIS AWS v7.1.0 alignment into an unbranded 2-page Buyer Security Summary PDF. Sending a concise, verifiable posture summary alongside your questionnaire response shortens procurement cycles without locking your startup into a five-figure annual contract.',
      },
    ],
  },
];
