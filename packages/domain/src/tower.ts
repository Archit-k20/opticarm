import {
  createTowerId,
  requireString,
  type Instant,
  type TenantId,
  type TowerId,
} from '@opticarm/core';
import { parseChainageKm } from './chainage.js';
import { towerCode } from './tower-code.js';

export type Tower = {
  readonly id: TowerId;
  readonly tenantId: TenantId;
  readonly code: string;
  readonly name: string;
  readonly locality: string;
  readonly chainageKm: number;
  readonly createdAt: Instant;
};

export type TowerDraft = {
  readonly code: string;
  readonly name: string;
  readonly locality: string;
  readonly chainageKm: number;
};

export function createTower(input: {
  readonly id?: TowerId;
  readonly tenantId: TenantId;
  readonly draft: TowerDraft;
  readonly now: Instant;
}): Tower {
  return {
    id: input.id ?? createTowerId(),
    tenantId: input.tenantId,
    code: towerCode(input.draft.code),
    name: requireString(input.draft.name, 'name', 120),
    locality: requireString(input.draft.locality, 'locality', 120),
    chainageKm: parseChainageKm(input.draft.chainageKm),
    createdAt: input.now,
  };
}
