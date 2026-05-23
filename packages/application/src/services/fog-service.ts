import { NotFoundError, createFogHoldId, parseFogHoldId, parseTowerId } from '@opticarm/core';
import {
  AUDIT_SUBJECTS,
  assertFogCapacity,
  clearFogHold,
  createFogHold,
  fogStatusLabel,
  type FogHold,
} from '@opticarm/domain';
import { requirePermission, type Principal } from '@opticarm/identity';
import { recordAudit, type AppContext } from '../context.js';

export type FogService = {
  open(principal: Principal, towerId: string, reason: string): Promise<FogHold>;
  clear(principal: Principal, holdId: string): Promise<FogHold>;
};

export function createFogService(ctx: AppContext): FogService {
  return {
    async open(principal, towerId, reason) {
      requirePermission(principal, 'fog:write');
      return ctx.uow.withTransaction(async (repos) => {
        const tower = await repos.findTowerById(principal.tenantId, parseTowerId(towerId));
        if (tower === undefined) {
          throw new NotFoundError('Tower not found');
        }
        const existing = await repos.listFogHolds(principal.tenantId);
        assertFogCapacity(existing.filter((hold) => hold.towerId === tower.id));
        const hold = createFogHold({
          id: createFogHoldId(ctx.ids),
          tenantId: principal.tenantId,
          towerId: tower.id,
          reason,
          now: ctx.clock.now(),
        });
        await repos.insertFogHold(hold);
        await recordAudit(ctx, repos, principal, {
          action: 'fog.opened',
          subjectType: AUDIT_SUBJECTS.fog,
          subjectId: hold.id,
          summary: `Opened fog hold at ${tower.code} (${fogStatusLabel(hold.status)})`,
        });
        return hold;
      });
    },
    async clear(principal, holdId) {
      requirePermission(principal, 'fog:write');
      return ctx.uow.withTransaction(async (repos) => {
        const hold = await repos.findFogHoldById(principal.tenantId, parseFogHoldId(holdId));
        if (hold === undefined) {
          throw new NotFoundError('Fog hold not found');
        }
        const cleared = clearFogHold(hold, ctx.clock.now());
        await repos.saveFogHold(cleared);
        await recordAudit(ctx, repos, principal, {
          action: 'fog.cleared',
          subjectType: AUDIT_SUBJECTS.fog,
          subjectId: cleared.id,
          summary: `Cleared fog hold (${fogStatusLabel(cleared.status)})`,
        });
        return cleared;
      });
    },
  };
}
