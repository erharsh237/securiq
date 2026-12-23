import { EventEmitter } from 'node:events';

export interface RealtimeMonitoringPayload {
  type: 'monitoring_event' | 'reconciliation_completed' | 'connected';
  orgId: string;
  awsAccountId?: string;
  eventId?: string;
  eventSource?: string;
  eventName?: string;
  region?: string;
  actorIdentity?: string | null;
  summary?: string | null;
  timestamp: string;
}

const bus = new EventEmitter();
bus.setMaxListeners(200);

export function publishMonitoringEvent(orgId: string, payload: RealtimeMonitoringPayload): void {
  if (!orgId) return;
  bus.emit(`org:${orgId}`, payload);
}

export function subscribeMonitoringEvents(
  orgId: string,
  listener: (payload: RealtimeMonitoringPayload) => void
): () => void {
  const channel = `org:${orgId}`;
  bus.on(channel, listener);
  return () => {
    bus.off(channel, listener);
  };
}
