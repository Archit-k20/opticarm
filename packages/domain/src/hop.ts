import {
  RuleViolationError,
  createHopId,
  type HopId,
  type Instant,
  type TenantId,
  type TowerId,
} from '@opticarm/core';
import { parseDistanceKm } from './distance.js';
import { hopDelayMin } from './hop-delay.js';
import type { Tower } from './tower.js';

export type Hop = {
  readonly id: HopId;
  readonly tenantId: TenantId;
  readonly fromTowerId: TowerId;
  readonly toTowerId: TowerId;
  readonly distanceKm: number;
  readonly delayMin: number;
  readonly createdAt: Instant;
};

export type HopDraft = {
  readonly fromTowerId: TowerId;
  readonly toTowerId: TowerId;
  readonly distanceKm: number;
};

export function createHop(input: {
  readonly id?: HopId;
  readonly tenantId: TenantId;
  readonly from: Tower;
  readonly to: Tower;
  readonly distanceKm: number;
  readonly now: Instant;
}): Hop {
  if (input.from.id === input.to.id) {
    throw new RuleViolationError('A hop must connect two distinct towers');
  }
  if (input.from.tenantId !== input.tenantId || input.to.tenantId !== input.tenantId) {
    throw new RuleViolationError('Hop towers must belong to the same tenant');
  }
  if (input.to.chainageKm <= input.from.chainageKm) {
    throw new RuleViolationError('A hop must follow increasing chainageKm');
  }
  const distanceKm = parseDistanceKm(input.distanceKm);
  return {
    id: input.id ?? createHopId(),
    tenantId: input.tenantId,
    fromTowerId: input.from.id,
    toTowerId: input.to.id,
    distanceKm,
    delayMin: hopDelayMin(distanceKm),
    createdAt: input.now,
  };
}
