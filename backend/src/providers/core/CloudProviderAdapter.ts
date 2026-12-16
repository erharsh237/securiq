import type { EvaluatedFinding } from '../../models/Finding';
import type {
  CloudProviderId,
  NormalizedAsset,
  NormalizedCloudEvent,
  NormalizedRelationship,
  ProviderConnectionCheck,
} from './types';

export interface ProviderCredentialsContext {
  roleArn: string;
  externalId: string;
  defaultRegion?: string;
}

/**
 * Provider-independent contract for cloud security engineering adapters.
 * AWS implements this first; Azure and GCP adapters can plug in without rewriting
 * detection, findings, risk analysis, or dashboard layers.
 */
export interface CloudProviderAdapter {
  readonly providerId: CloudProviderId;

  validateConnection(ctx: ProviderCredentialsContext): Promise<ProviderConnectionCheck>;

  discoverInventory(ctx: ProviderCredentialsContext): Promise<{
    assets: NormalizedAsset[];
    relationships: NormalizedRelationship[];
    enabledRegions: string[];
    partialErrors: string[];
  }>;

  evaluateSecurity(ctx: ProviderCredentialsContext): Promise<EvaluatedFinding[]>;

  normalizeEvent(payload: unknown): NormalizedCloudEvent | null;
}
