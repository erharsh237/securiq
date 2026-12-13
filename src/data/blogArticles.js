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
];
