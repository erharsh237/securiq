import type { CloudProviderAdapter } from './CloudProviderAdapter';
import type { CloudProviderId } from './types';

const adapters = new Map<CloudProviderId, CloudProviderAdapter>();

export function registerProviderAdapter(adapter: CloudProviderAdapter): void {
  adapters.set(adapter.providerId, adapter);
}

export function getProviderAdapter(providerId: CloudProviderId): CloudProviderAdapter {
  const adapter = adapters.get(providerId);
  if (!adapter) {
    throw new Error(`Cloud provider adapter '${providerId}' is not configured or supported yet.`);
  }
  return adapter;
}

export function listSupportedProviders(): CloudProviderId[] {
  return Array.from(adapters.keys());
}
