import {
  RuleViolationError,
  createMessageId,
  type Instant,
  type MessageId,
  type TenantId,
  type TowerId,
} from '@opticarm/core';
import { buildMessagePayload } from './message-payload.js';
import type { MessageStatus } from './types.js';
import type { Tower } from './tower.js';

export type Message = {
  readonly id: MessageId;
  readonly tenantId: TenantId;
  readonly originId: TowerId;
  readonly destId: TowerId;
  readonly glyphs: readonly number[];
  readonly checksum: number;
  readonly status: MessageStatus;
  readonly createdAt: Instant;
  readonly updatedAt: Instant;
};

export type MessageDraft = {
  readonly originId: TowerId;
  readonly destId: TowerId;
  readonly glyphs: readonly number[];
};

export function createMessage(input: {
  readonly id?: MessageId;
  readonly tenantId: TenantId;
  readonly origin: Tower;
  readonly dest: Tower;
  readonly glyphs: readonly number[];
  readonly now: Instant;
}): Message {
  if (input.origin.id === input.dest.id) {
    throw new RuleViolationError('Message origin and destination must differ');
  }
  const payload = buildMessagePayload(input.glyphs);
  return {
    id: input.id ?? createMessageId(),
    tenantId: input.tenantId,
    originId: input.origin.id,
    destId: input.dest.id,
    glyphs: payload.glyphs,
    checksum: payload.checksum,
    status: 'drafted',
    createdAt: input.now,
    updatedAt: input.now,
  };
}
