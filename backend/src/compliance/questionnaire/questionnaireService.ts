import type { RuleId } from '../../models/Finding';

export interface QuestionnaireItem {
  question: string;
  answer: string;
  status: 'PASS' | 'FAIL' | 'NOT_ASSESSED';
  mappedRuleIds: RuleId[];
}

export const DEFAULT_BUYER_QUESTIONS = [
  'Is MFA enforced on the AWS root account and IAM administrators?',
  'Are unused IAM access keys rotated or disabled within 90 days?',
  'Are S3 buckets blocked from public access and encrypted at rest?',
  'Are sensitive administrative and database ports (SSH, RDP, PostgreSQL, MySQL) restricted from 0.0.0.0/0?',
  'Are EBS volumes and RDS databases encrypted at rest with automated backups enabled?',
  'Is multi-region AWS CloudTrail audit logging enabled?',
];

const QUESTION_RULE_MAP: Array<{ pattern: RegExp; rules: RuleId[] }> = [
  { pattern: /(mfa|root|admin)/i, rules: ['IAM-01', 'IAM-02'] },
  { pattern: /(key|rotate|90|iam)/i, rules: ['IAM-03'] },
  { pattern: /(s3|bucket|public access|object storage)/i, rules: ['S3-01', 'S3-02'] },
  { pattern: /(port|ssh|rdp|postgres|mysql|security group|firewall|0\.0\.0\.0)/i, rules: ['EC2-01'] },
  { pattern: /(ebs|rds|database|backup|encrypt)/i, rules: ['EC2-02', 'RDS-01', 'RDS-02'] },
  { pattern: /(cloudtrail|log|audit trail|monitoring)/i, rules: ['LOG-01'] },
];

export function generateQuestionnaireAnswers(params: {
  questions: string[];
  findings: Array<{ rule_id: string; status: string }>;
  lastScannedAt: string | null;
}): QuestionnaireItem[] {
  const checkedAt = params.lastScannedAt
    ? `Verified on ${new Date(params.lastScannedAt).toLocaleDateString()}`
    : 'Not yet scanned';

  return params.questions
    .map((q) => q.trim())
    .filter(Boolean)
    .slice(0, 50)
    .map((question) => {
      const matched = QUESTION_RULE_MAP.find((m) => m.pattern.test(question));
      const mappedRuleIds = matched ? matched.rules : [];

      if (mappedRuleIds.length === 0) {
        return {
          question,
          answer:
            'Not directly covered by Securiq Seed Top 10 AWS checks. Please answer based on your internal security policies.',
          status: 'NOT_ASSESSED',
          mappedRuleIds: [],
        };
      }

      const relevant = params.findings.filter((f) => mappedRuleIds.includes(f.rule_id as RuleId));
      if (relevant.length === 0) {
        return {
          question,
          answer: `Not yet assessed (${mappedRuleIds.join(', ')}). Connect an AWS account and run a scan to generate live evidence.`,
          status: 'NOT_ASSESSED',
          mappedRuleIds,
        };
      }

      const failingCount = relevant.filter((f) => f.status === 'FAIL').length;
      if (failingCount === 0) {
        return {
          question,
          answer: `Yes — all evaluated ${mappedRuleIds.join(', ')} checks currently PASS (${checkedAt}).`,
          status: 'PASS',
          mappedRuleIds,
        };
      }

      return {
        question,
        answer: `In progress — ${failingCount} open finding(s) remain under ${mappedRuleIds.join(', ')} (${checkedAt}). Remediation is tracked in Securiq.`,
        status: 'FAIL',
        mappedRuleIds,
      };
    });
}
