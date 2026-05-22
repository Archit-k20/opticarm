import type { AuditEntry } from '@opticarm/core';
import { requirePermission, type Principal } from '@opticarm/identity';
import type { AppContext } from '../context.js';
export type AuditService = { list(principal: Principal): Promise<readonly AuditEntry[]> };
export function createAuditService(ctx: AppContext): AuditService {
  return {
    async list(principal) {
      requirePermission(principal, 'audit:read');
      return ctx.uow.repositories.listAudit(principal.tenantId);
    },
  };
}
