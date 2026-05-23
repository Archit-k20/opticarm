import { NotFoundError, createHopId, parseTowerId } from '@opticarm/core';
import {
  AUDIT_SUBJECTS,
  assertHopPairAvailable,
  createHop,
  hopDelayMin,
  type Hop,
} from '@opticarm/domain';
import { requirePermission, type Principal } from '@opticarm/identity';
import { recordAudit, type AppContext } from '../context.js';

export type HopDraft = {
  readonly fromTowerId: string;
  readonly toTowerId: string;
  readonly distanceKm: number;
};

export type HopService = {
  create(principal: Principal, draft: HopDraft): Promise<Hop>;
  list(principal: Principal): Promise<readonly Hop[]>;
};

export function createHopService(ctx: AppContext): HopService {
  return {
    async create(principal, draft) {
      requirePermission(principal, 'hop:write');
      return ctx.uow.withTransaction(async (repos) => {
        const from = await repos.findTowerById(principal.tenantId, parseTowerId(draft.fromTowerId));
        const to = await repos.findTowerById(principal.tenantId, parseTowerId(draft.toTowerId));
        if (from === undefined || to === undefined) {
          throw new NotFoundError('Tower not found');
        }
        const hops = await repos.listHops(principal.tenantId);
        assertHopPairAvailable(from.id, to.id, hops);
        const hop = createHop({
          id: createHopId(ctx.ids),
          tenantId: principal.tenantId,
          from,
          to,
          distanceKm: draft.distanceKm,
          now: ctx.clock.now(),
        });
        const delay = hopDelayMin(draft.distanceKm);
        await repos.insertHop(hop);
        await recordAudit(ctx, repos, principal, {
          action: 'hop.created',
          subjectType: AUDIT_SUBJECTS.hop,
          subjectId: hop.id,
          summary: `Hop ${from.code} to ${to.code} delay ${delay} min`,
        });
        return hop;
      });
    },
    async list(principal) {
      requirePermission(principal, 'hop:read');
      return ctx.uow.repositories.listHops(principal.tenantId);
    },
  };
}
