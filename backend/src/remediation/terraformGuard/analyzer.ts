export interface TerraformGuardIssue {
  ruleId: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  line: number;
  title: string;
  suggestion: string;
}

/**
 * Deterministic Pre-Deploy Terraform HCL Guard.
 * Scans submitted .tf content for common AWS misconfigurations before merge.
 */
export function analyzeTerraformHcl(hcl: string): {
  passed: boolean;
  issues: TerraformGuardIssue[];
} {
  const lines = hcl.split(/\r?\n/);
  const issues: TerraformGuardIssue[] = [];

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    if (/0\.0\.0\.0\/0/.test(line) && /(22|3389|5432|3306)/.test(hcl)) {
      issues.push({
        ruleId: 'EC2-01',
        severity: 'CRITICAL',
        line: lineNum,
        title: 'Security Group ingress open to 0.0.0.0/0 alongside sensitive port',
        suggestion: 'Restrict cidr_blocks to your corporate VPN/bastion CIDR instead of ["0.0.0.0/0"].',
      });
    }

    if (/block_public_acls\s*=\s*false|block_public_policy\s*=\s*false|ignore_public_acls\s*=\s*false|restrict_public_buckets\s*=\s*false/i.test(line)) {
      issues.push({
        ruleId: 'S3-01',
        severity: 'CRITICAL',
        line: lineNum,
        title: 'S3 Public Access Block setting disabled',
        suggestion: 'Set block_public_acls, block_public_policy, ignore_public_acls, and restrict_public_buckets to true.',
      });
    }

    if (/publicly_accessible\s*=\s*true/i.test(line)) {
      issues.push({
        ruleId: 'RDS-01',
        severity: 'CRITICAL',
        line: lineNum,
        title: 'RDS instance configured as publicly_accessible = true',
        suggestion: 'Change to publicly_accessible = false and place RDS in private subnets.',
      });
    }

    if (/storage_encrypted\s*=\s*false/i.test(line)) {
      issues.push({
        ruleId: 'RDS-02',
        severity: 'HIGH',
        line: lineNum,
        title: 'RDS storage_encrypted is disabled',
        suggestion: 'Set storage_encrypted = true.',
      });
    }
  });

  return {
    passed: issues.length === 0,
    issues,
  };
}
