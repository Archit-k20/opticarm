import type { FogHoldStatus, MessageStatus } from './types.js';

export const MESSAGE_STATUS_LABELS: Readonly<Record<MessageStatus, string>> = Object.freeze({
  drafted: 'drafted',
  dispatched: 'dispatched',
  relayed: 'relayed',
  delivered: 'delivered',
  cancelled: 'cancelled',
});

export const FOG_STATUS_LABELS: Readonly<Record<FogHoldStatus, string>> = Object.freeze({
  open: 'open',
  cleared: 'cleared',
});

export function statusLabel(status: MessageStatus): string {
  return MESSAGE_STATUS_LABELS[status];
}

export function fogStatusLabel(status: FogHoldStatus): string {
  return FOG_STATUS_LABELS[status];
}
