import {
  createFogHoldId,
  requireString,
  type FogHoldId,
  type Instant,
  type TenantId,
  type TowerId,
} from '@opticarm/core';
import type { FogHoldStatus } from './types.js';

export type FogHold = {
  readonly id: FogHoldId;
  readonly tenantId: TenantId;
  readonly towerId: TowerId;
  readonly reason: string;
  readonly status: FogHoldStatus;
  readonly openedAt: Instant;
  readonly clearedAt: Instant | null;
};

export function createFogHold(input: {
  readonly id?: FogHoldId;
  readonly tenantId: TenantId;
  readonly towerId: TowerId;
  readonly reason: string;
  readonly now: Instant;
}): FogHold {
  return {
    id: input.id ?? createFogHoldId(),
    tenantId: input.tenantId,
    towerId: input.towerId,
    reason: requireString(input.reason, 'reason', 160),
    status: 'open',
    openedAt: input.now,
    clearedAt: null,
  };
}

export function clearFogHold(hold: FogHold, now: Instant): FogHold {
  return { ...hold, status: 'cleared', clearedAt: now };
}

export function isOpenFogHold(hold: FogHold): boolean {
  return hold.status === 'open';
}
