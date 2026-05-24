import { NotFoundError, createSignalId, parseSignalId, parseTowerId } from '@opticarm/core';
import {
  AUDIT_SUBJECTS,
  createSignal,
  encodeGlyph,
  setArmPositions,
  type Signal,
} from '@opticarm/domain';
import { requirePermission, type Principal } from '@opticarm/identity';
import { recordAudit, type AppContext } from '../context.js';

export type SignalDraft = {
  readonly towerId: string;
  readonly upperPos: number;
  readonly lowerPos: number;
};

export type SignalService = {
  record(principal: Principal, draft: SignalDraft): Promise<Signal>;
  get(principal: Principal, signalId: string): Promise<Signal>;
};

export function createSignalService(ctx: AppContext): SignalService {
  return {
    async record(principal, draft) {
      requirePermission(principal, 'signal:write');
      return ctx.uow.withTransaction(async (repos) => {
        const tower = await repos.findTowerById(principal.tenantId, parseTowerId(draft.towerId));
        if (tower === undefined) {
          throw new NotFoundError('Tower not found');
        }
        const now = ctx.clock.now();
        const signal = createSignal({
          id: createSignalId(ctx.ids),
          tenantId: principal.tenantId,
          towerId: tower.id,
          draft: { upperPos: draft.upperPos, lowerPos: draft.lowerPos },
          now,
        });
        const glyph = encodeGlyph(draft.upperPos, draft.lowerPos);
        const arm = await repos.findArmByTower(principal.tenantId, tower.id);
        if (arm !== undefined) {
          await repos.saveArm(
            setArmPositions(arm, { upperPos: draft.upperPos, lowerPos: draft.lowerPos }, now),
          );
        }
        await repos.insertSignal(signal);
        await recordAudit(ctx, repos, principal, {
          action: 'signal.recorded',
          subjectType: AUDIT_SUBJECTS.signal,
          subjectId: signal.id,
          summary: `Recorded glyph ${glyph} at ${tower.code}`,
        });
        return signal;
      });
    },
    async get(principal, signalId) {
      requirePermission(principal, 'signal:read');
      const signal = await ctx.uow.repositories.findSignalById(
        principal.tenantId,
        parseSignalId(signalId),
      );
      if (signal === undefined) {
        throw new NotFoundError('Signal not found');
      }
      return signal;
    },
  };
}
