import { IllegalTransitionError, type Instant } from '@opticarm/core';
import type { Message } from './message.js';
import type { MessageStatus } from './types.js';
import { statusLabel } from './status-labels.js';

const ALLOWED: Readonly<Record<MessageStatus, readonly MessageStatus[]>> = Object.freeze({
  drafted: Object.freeze(['dispatched', 'cancelled'] as const satisfies readonly MessageStatus[]),
  dispatched: Object.freeze(['relayed', 'cancelled'] as const satisfies readonly MessageStatus[]),
  relayed: Object.freeze(['delivered'] as const satisfies readonly MessageStatus[]),
  delivered: Object.freeze([] as const satisfies readonly MessageStatus[]),
  cancelled: Object.freeze([] as const satisfies readonly MessageStatus[]),
});

export function canTransitionMessage(from: MessageStatus, to: MessageStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function transitionMessage(message: Message, to: MessageStatus, now: Instant): Message {
  if (!canTransitionMessage(message.status, to)) {
    throw new IllegalTransitionError(statusLabel(message.status), statusLabel(to));
  }
  return { ...message, status: to, updatedAt: now };
}

export function dispatchMessage(message: Message, now: Instant): Message {
  return transitionMessage(message, 'dispatched', now);
}

export function relayMessage(message: Message, now: Instant): Message {
  return transitionMessage(message, 'relayed', now);
}

export function deliverMessage(message: Message, now: Instant): Message {
  return transitionMessage(message, 'delivered', now);
}

export function cancelMessage(message: Message, now: Instant): Message {
  return transitionMessage(message, 'cancelled', now);
}
