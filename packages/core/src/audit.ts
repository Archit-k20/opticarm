/** Audit entry types for Opticarm operations. */

import type { Instant } from './instant.js';
import type { AuditId, TenantId, UserId } from './ids.js';

export type AuditAction =
  | 'tenant.created'
  | 'user.created'
  | 'credential.issued'
  | 'tower.created'
  | 'arm.set'
  | 'signal.recorded'
  | 'hop.created'
  | 'message.drafted'
  | 'message.dispatched'
  | 'message.relayed'
  | 'message.delivered'
  | 'message.cancelled'
  | 'fog.opened'
  | 'fog.cleared';

export type AuditDraft = {
  readonly actorId: UserId;
  readonly action: AuditAction;
  readonly subjectType: string;
  readonly subjectId: string;
  readonly summary: string;
  readonly metadata?: Readonly<Record<string, string | number | boolean | null>>;
};

export type AuditEntry = {
  readonly id: AuditId;
  readonly tenantId: TenantId;
  readonly occurredAt: Instant;
  readonly actorId: UserId;
  readonly action: AuditAction;
  readonly subjectType: string;
  readonly subjectId: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
};

export function createAuditEntry(input: {
  readonly id: AuditId;
  readonly tenantId: TenantId;
  readonly occurredAt: Instant;
  readonly draft: AuditDraft;
}): AuditEntry {
  return {
    id: input.id,
    tenantId: input.tenantId,
    occurredAt: input.occurredAt,
    actorId: input.draft.actorId,
    action: input.draft.action,
    subjectType: input.draft.subjectType,
    subjectId: input.draft.subjectId,
    summary: input.draft.summary,
    metadata: input.draft.metadata ?? {},
  };
}
