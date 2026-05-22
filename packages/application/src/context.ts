/**
 * Shared service context. Every timestamp and id comes from here.
 */

import {
  createAuditEntry,
  createAuditId,
  type AuditAction,
  type Clock,
  type IdProvider,
  type OpticarmConfig,
  type TenantId,
} from '@opticarm/core';
import type { Principal } from '@opticarm/identity';
import type { Repositories, UnitOfWork } from '@opticarm/persistence';

export type AppContext = {
  readonly clock: Clock;
  readonly ids: IdProvider;
  readonly config: OpticarmConfig;
  readonly uow: UnitOfWork;
};

export async function recordAudit(
  ctx: AppContext,
  repositories: Repositories,
  principal: Principal,
  input: {
    readonly action: AuditAction;
    readonly subjectType: string;
    readonly subjectId: string;
    readonly summary: string;
  },
): Promise<void> {
  const entry = createAuditEntry({
    id: createAuditId(ctx.ids),
    tenantId: principal.tenantId,
    occurredAt: ctx.clock.now(),
    draft: {
      actorId: principal.userId,
      action: input.action,
      subjectType: input.subjectType,
      subjectId: input.subjectId,
      summary: input.summary,
    },
  });
  await repositories.insertAudit(entry);
}

export function scopeOf(principal: Principal): TenantId {
  return principal.tenantId;
}
