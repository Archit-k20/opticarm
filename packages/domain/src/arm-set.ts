import type { Instant } from '@opticarm/core';
import { parseArmPosition } from './arm-position.js';
import type { Arm, ArmDraft } from './arm.js';

export function setArmPositions(arm: Arm, draft: ArmDraft, now: Instant): Arm {
  return {
    ...arm,
    upperPos: parseArmPosition(draft.upperPos, 'upperPos'),
    lowerPos: parseArmPosition(draft.lowerPos, 'lowerPos'),
    updatedAt: now,
  };
}
