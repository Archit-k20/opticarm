import { createArmId, type ArmId, type Instant, type TenantId, type TowerId } from '@opticarm/core';
import { parseArmPosition } from './arm-position.js';

export type Arm = {
  readonly id: ArmId;
  readonly tenantId: TenantId;
  readonly towerId: TowerId;
  readonly upperPos: number;
  readonly lowerPos: number;
  readonly createdAt: Instant;
  readonly updatedAt: Instant;
};

export type ArmDraft = {
  readonly upperPos: number;
  readonly lowerPos: number;
};

export function createArm(input: {
  readonly id?: ArmId;
  readonly tenantId: TenantId;
  readonly towerId: TowerId;
  readonly draft: ArmDraft;
  readonly now: Instant;
}): Arm {
  return {
    id: input.id ?? createArmId(),
    tenantId: input.tenantId,
    towerId: input.towerId,
    upperPos: parseArmPosition(input.draft.upperPos, 'upperPos'),
    lowerPos: parseArmPosition(input.draft.lowerPos, 'lowerPos'),
    createdAt: input.now,
    updatedAt: input.now,
  };
}

export function restArmDraft(): ArmDraft {
  return { upperPos: 0, lowerPos: 0 };
}
