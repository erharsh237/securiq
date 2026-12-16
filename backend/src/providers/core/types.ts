export type CloudProviderId = 'aws' | 'azure' | 'gcp';

export type ConnectionHealthState =
  | 'not_connected'
  | 'connection_pending'
  | 'connected'
  | 'permission_incomplete'
  | 'authentication_failed'
  | 'monitoring_degraded'
  | 'disconnected';

export type MonitoringHealthStatus =
  | 'active'
  | 'degraded'
  | 'reconciliation_only'
  | 'paused'
  | 'connection_error';

export type ExposureStatus = 'public' | 'internal' | 'restricted' | 'unknown';

export interface NormalizedAsset {
  provider: CloudProviderId;
  accountId: string;
  region: string;
  resourceType: string;
  resourceId: string;
  resourceName: string;
  exposureStatus: ExposureStatus;
  configSnapshot: Record<string, unknown>;
  observedAt: string;
}

export interface NormalizedRelationship {
  sourceResourceType: string;
  sourceResourceId: string;
  targetResourceType: string;
  targetResourceId: string;
  relationshipType: string;
  confidence: 'VERIFIED' | 'POTENTIAL';
  evidence: Record<string, unknown>;
}

export interface NormalizedCloudEvent {
  provider: CloudProviderId;
  providerEventId: string;
  accountExternalRef: string;
  eventSource: string;
  eventName: string;
  region: string;
  affectedResourceArn?: string;
  actorIdentity?: string;
  plainEnglishSummary?: string;
  eventTime: string;
  rawSummary: Record<string, unknown>;
}

export interface ProviderConnectionCheck {
  valid: boolean;
  state: ConnectionHealthState;
  accountIdentifier?: string;
  enabledRegions?: string[];
  missingPermissions?: string[];
  errorMessage?: string;
}
