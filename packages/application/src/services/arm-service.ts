import { NotFoundError, parseTowerId } from '@opticarm/core';
import {
  AUDIT_SUBJECTS,
  encodeGlyph,
  semaphoreSummary,
  setArmPositions,
  type Arm,
} from '@opticarm/domain';
import { requirePermission, type Principal } from '@opticarm/identity';
import { recordAudit, type AppContext } from '../context.js';

export type ArmService = {
  setArms(
    principal: Principal,
    towerId: string,
    draft: { readonly upperPos: number; readonly lowerPos: number },
  ): Promise<Arm>;
};

export function createArmService(ctx: AppContext): ArmService {
  return {
    async setArms(principal, towerId, draft) {
      requirePermission(principal, 'arm:write');
      return ctx.uow.withTransaction(async (repos) => {
        const tower = await repos.findTowerById(principal.tenantId, parseTowerId(towerId));
        if (tower === undefined) {
          throw new NotFoundError('Tower not found');
        }
        const arm = await repos.findArmByTower(principal.tenantId, tower.id);
        if (arm === undefined) {
          throw new NotFoundError('Arm not found');
        }
        const glyph = encodeGlyph(draft.upperPos, draft.lowerPos);
        const updated = setArmPositions(arm, draft, ctx.clock.now());
        await repos.saveArm(updated);
        await recordAudit(ctx, repos, principal, {
          action: 'arm.set',
          subjectType: AUDIT_SUBJECTS.arm,
          subjectId: updated.id,
          summary: `Set ${semaphoreSummary(tower.code)} glyph ${glyph}`,
        });
        return updated;
      });
    },
  };
}
