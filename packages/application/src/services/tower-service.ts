import {
  ConflictError,
  NotFoundError,
  createArmId,
  createTowerId,
  parseTowerId,
} from '@opticarm/core';
import {
  AUDIT_SUBJECTS,
  createArm,
  createTower,
  restArmDraft,
  roleLabel,
  type Arm,
  type Tower,
} from '@opticarm/domain';
import { requirePermission, type Principal } from '@opticarm/identity';
import { recordAudit, type AppContext } from '../context.js';

export type TowerDraft = {
  readonly code: string;
  readonly name: string;
  readonly locality: string;
  readonly chainageKm: number;
};

export type TowerService = {
  createTower(principal: Principal, draft: TowerDraft): Promise<Tower>;
  getTower(principal: Principal, towerId: string): Promise<Tower>;
  listTowers(principal: Principal): Promise<readonly Tower[]>;
  getArm(principal: Principal, towerId: string): Promise<Arm>;
};

export function createTowerService(ctx: AppContext): TowerService {
  return {
    async createTower(principal, draft) {
      requirePermission(principal, 'tower:write');
      return ctx.uow.withTransaction(async (repos) => {
        const code = draft.code.toUpperCase();
        if ((await repos.findTowerByCode(principal.tenantId, code)) !== undefined) {
          throw new ConflictError('Tower code is already in use', { details: { code } });
        }
        if ((await repos.findTowerByChainage(principal.tenantId, draft.chainageKm)) !== undefined) {
          throw new ConflictError('Tower chainageKm is already in use', {
            details: { chainageKm: draft.chainageKm },
          });
        }
        const now = ctx.clock.now();
        const tower = createTower({
          id: createTowerId(ctx.ids),
          tenantId: principal.tenantId,
          draft,
          now,
        });
        const arm = createArm({
          id: createArmId(ctx.ids),
          tenantId: principal.tenantId,
          towerId: tower.id,
          draft: restArmDraft(),
          now,
        });
        await repos.insertTower(tower);
        await repos.insertArm(arm);
        await recordAudit(ctx, repos, principal, {
          action: 'tower.created',
          subjectType: AUDIT_SUBJECTS.tower,
          subjectId: tower.id,
          summary: `${roleLabel(principal.role)} opened tower ${tower.code}`,
        });
        return tower;
      });
    },
    async getTower(principal, towerId) {
      requirePermission(principal, 'tower:read');
      const tower = await ctx.uow.repositories.findTowerById(
        principal.tenantId,
        parseTowerId(towerId),
      );
      if (tower === undefined) {
        throw new NotFoundError('Tower not found');
      }
      return tower;
    },
    async listTowers(principal) {
      requirePermission(principal, 'tower:read');
      return ctx.uow.repositories.listTowers(principal.tenantId);
    },
    async getArm(principal, towerId) {
      requirePermission(principal, 'arm:read');
      const arm = await ctx.uow.repositories.findArmByTower(
        principal.tenantId,
        parseTowerId(towerId),
      );
      if (arm === undefined) {
        throw new NotFoundError('Arm not found');
      }
      return arm;
    },
  };
}
