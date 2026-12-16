import { collectCloudTrailData } from '../../collectors/cloudtrailCollector';
import { collectEc2RegionData } from '../../collectors/ec2Collector';
import { collectIamData } from '../../collectors/iamCollector';
import { collectRdsRegionData } from '../../collectors/rdsCollector';
import { collectS3Data } from '../../collectors/s3Collector';
import { assumeReadOnlyRole, extractAwsAccountId, getEnabledRegions } from '../../config/awsClient';
import { runFullEvaluationForCredentials } from '../../services/scanService';
import type { CloudProviderAdapter, ProviderCredentialsContext } from '../core/CloudProviderAdapter';
import { registerProviderAdapter } from '../core/registry';
import type {
  NormalizedAsset,
  NormalizedCloudEvent,
  NormalizedRelationship,
  ProviderConnectionCheck,
} from '../core/types';

export class AwsProviderAdapter implements CloudProviderAdapter {
  readonly providerId = 'aws' as const;

  async validateConnection(ctx: ProviderCredentialsContext): Promise<ProviderConnectionCheck> {
    const accountId = extractAwsAccountId(ctx.roleArn);
    if (!accountId) {
      return {
        valid: false,
        state: 'authentication_failed',
        errorMessage: 'Invalid IAM Role ARN format.',
      };
    }
    try {
      const region = ctx.defaultRegion || process.env.AWS_REGION || 'us-east-1';
      const creds = await assumeReadOnlyRole({
        roleArn: ctx.roleArn,
        externalId: ctx.externalId,
        region,
      });
      const regions = await getEnabledRegions(creds, region);
      return {
        valid: true,
        state: 'connected',
        accountIdentifier: accountId,
        enabledRegions: regions,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'STS AssumeRole failed.';
      return {
        valid: false,
        state: message.toLowerCase().includes('accessdenied') ? 'permission_incomplete' : 'authentication_failed',
        accountIdentifier: accountId,
        errorMessage: message,
      };
    }
  }

  async discoverInventory(ctx: ProviderCredentialsContext): Promise<{
    assets: NormalizedAsset[];
    relationships: NormalizedRelationship[];
    enabledRegions: string[];
    partialErrors: string[];
  }> {
    const defaultRegion = ctx.defaultRegion || process.env.AWS_REGION || 'us-east-1';
    const accountId = extractAwsAccountId(ctx.roleArn) || '000000000000';
    const creds = await assumeReadOnlyRole({
      roleArn: ctx.roleArn,
      externalId: ctx.externalId,
      region: defaultRegion,
    });

    const enabledRegions = await getEnabledRegions(creds, defaultRegion);
    const now = new Date().toISOString();
    const assets: NormalizedAsset[] = [];
    const relationships: NormalizedRelationship[] = [];
    const partialErrors: string[] = [];

    const [iamRes, s3Res, ec2Res, rdsRes, ctRes] = await Promise.allSettled([
      collectIamData(creds, accountId),
      collectS3Data(creds, accountId, defaultRegion),
      Promise.all(enabledRegions.map((r) => collectEc2RegionData(creds, accountId, r))),
      Promise.all(enabledRegions.map((r) => collectRdsRegionData(creds, accountId, r))),
      collectCloudTrailData(creds, defaultRegion),
    ]);

    if (iamRes.status === 'fulfilled') {
      for (const user of iamRes.value.users) {
        assets.push({
          provider: 'aws',
          accountId,
          region: 'global',
          resourceType: 'AWS::IAM::User',
          resourceId: user.arn,
          resourceName: user.userName,
          exposureStatus: user.hasAdminAccess && !user.hasMfa ? 'public' : 'internal',
          configSnapshot: {
            hasMfa: user.hasMfa,
            hasAdminAccess: user.hasAdminAccess,
            accessKeyCount: user.accessKeys.length,
          },
          observedAt: now,
        });
      }
    } else {
      partialErrors.push(`IAM collection failed: ${iamRes.reason}`);
    }

    if (s3Res.status === 'fulfilled') {
      for (const bucket of s3Res.value.buckets) {
        const publicExposed =
          !s3Res.value.accountBlockPublicAccessEnabled || !bucket.blockPublicAccessEnabled;
        assets.push({
          provider: 'aws',
          accountId,
          region: bucket.region || defaultRegion,
          resourceType: 'AWS::S3::Bucket',
          resourceId: `arn:aws:s3:::${bucket.name}`,
          resourceName: bucket.name,
          exposureStatus: publicExposed ? 'public' : 'restricted',
          configSnapshot: {
            blockPublicAccessEnabled: bucket.blockPublicAccessEnabled,
            defaultEncryptionEnabled: bucket.defaultEncryptionEnabled,
            encryptionAlgorithm: bucket.encryptionAlgorithm || null,
          },
          observedAt: now,
        });
      }
    } else {
      partialErrors.push(`S3 collection failed: ${s3Res.reason}`);
    }

    if (ec2Res.status === 'fulfilled') {
      for (const regionData of ec2Res.value) {
        for (const sg of regionData.securityGroups) {
          const hasOpenIngress = sg.ingressRules.some(
            (r) => r.cidrRanges.includes('0.0.0.0/0') || r.ipv6Ranges.includes('::/0')
          );
          assets.push({
            provider: 'aws',
            accountId,
            region: regionData.region,
            resourceType: 'AWS::EC2::SecurityGroup',
            resourceId: sg.groupId,
            resourceName: sg.groupName,
            exposureStatus: hasOpenIngress ? 'public' : 'restricted',
            configSnapshot: {
              ingressRuleCount: sg.ingressRules.length,
              hasOpenIngress,
            },
            observedAt: now,
          });
        }
      }
    } else {
      partialErrors.push(`EC2 collection failed: ${ec2Res.reason}`);
    }

    if (rdsRes.status === 'fulfilled') {
      for (const db of rdsRes.value.flat()) {
        assets.push({
          provider: 'aws',
          accountId,
          region: db.region,
          resourceType: 'AWS::RDS::DBInstance',
          resourceId: db.arn,
          resourceName: db.dbInstanceIdentifier,
          exposureStatus: db.publiclyAccessible ? 'public' : 'restricted',
          configSnapshot: {
            publiclyAccessible: db.publiclyAccessible,
            storageEncrypted: db.storageEncrypted,
            backupRetentionPeriod: db.backupRetentionPeriod,
          },
          observedAt: now,
        });
      }
    } else {
      partialErrors.push(`RDS collection failed: ${rdsRes.reason}`);
    }

    if (ctRes.status === 'fulfilled') {
      for (const trail of ctRes.value) {
        const trailId = trail.trailArn || `trail:${trail.name}`;
        assets.push({
          provider: 'aws',
          accountId,
          region: defaultRegion,
          resourceType: 'AWS::CloudTrail::Trail',
          resourceId: trailId,
          resourceName: trail.name,
          exposureStatus: 'internal',
          configSnapshot: {
            isMultiRegionTrail: trail.isMultiRegionTrail,
            isLogging: trail.isLogging,
            s3BucketName: trail.s3BucketName || null,
          },
          observedAt: now,
        });
        if (trail.s3BucketName) {
          relationships.push({
            sourceResourceType: 'AWS::CloudTrail::Trail',
            sourceResourceId: trailId,
            targetResourceType: 'AWS::S3::Bucket',
            targetResourceId: `arn:aws:s3:::${trail.s3BucketName}`,
            relationshipType: 'DELIVERS_LOGS_TO',
            confidence: 'VERIFIED',
            evidence: { s3BucketName: trail.s3BucketName },
          });
        }
      }
    } else {
      partialErrors.push(`CloudTrail collection failed: ${ctRes.reason}`);
    }

    return { assets, relationships, enabledRegions, partialErrors };
  }

  async evaluateSecurity(ctx: ProviderCredentialsContext) {
    return runFullEvaluationForCredentials(ctx);
  }

  normalizeEvent(payload: unknown): NormalizedCloudEvent | null {
    if (!payload || typeof payload !== 'object') return null;
    const raw = payload as Record<string, unknown>;
    const detail = (raw.detail && typeof raw.detail === 'object' ? raw.detail : raw) as Record<
      string,
      unknown
    >;

    const providerEventId = String(raw.id || detail.eventID || '');
    const accountExternalRef = String(raw.account || detail.recipientAccountId || '');
    const eventSource = String(detail.eventSource || raw.source || '');
    const eventName = String(detail.eventName || raw['detail-type'] || '');
    const region = String(raw.region || detail.awsRegion || 'global');
    const eventTime = String(raw.time || detail.eventTime || new Date().toISOString());

    if (!providerEventId || !/^\d{12}$/.test(accountExternalRef) || !eventSource || !eventName) {
      return null;
    }

    const reqParams =
      detail.requestParameters && typeof detail.requestParameters === 'object'
        ? (detail.requestParameters as Record<string, unknown>)
        : {};
    const affectedResourceArn =
      typeof reqParams.bucketName === 'string'
        ? `arn:aws:s3:::${reqParams.bucketName}`
        : typeof reqParams.groupId === 'string'
          ? reqParams.groupId
          : typeof reqParams.dBInstanceIdentifier === 'string'
            ? reqParams.dBInstanceIdentifier
            : undefined;

    const userIdentity =
      detail.userIdentity && typeof detail.userIdentity === 'object'
        ? (detail.userIdentity as Record<string, unknown>)
        : {};
    const actorIdentity =
      typeof userIdentity.userName === 'string'
        ? `${String(userIdentity.type || 'IAMUser')} ${userIdentity.userName}`
        : typeof userIdentity.arn === 'string'
          ? String(userIdentity.arn)
          : typeof userIdentity.type === 'string'
            ? String(userIdentity.type)
            : 'Unknown AWS Principal';

    const targetLabel = affectedResourceArn || eventSource;
    const plainEnglishSummary = `${actorIdentity} ran ${eventName} on ${targetLabel} in ${region}`;

    return {
      provider: 'aws',
      providerEventId,
      accountExternalRef,
      eventSource,
      eventName,
      region,
      affectedResourceArn,
      actorIdentity,
      plainEnglishSummary,
      eventTime,
      rawSummary: {
        eventSource,
        eventName,
        region,
        actorIdentity,
        plainEnglishSummary,
        affectedResourceArn: affectedResourceArn || null,
      },
    };
  }
}

export const awsAdapter = new AwsProviderAdapter();
registerProviderAdapter(awsAdapter);
