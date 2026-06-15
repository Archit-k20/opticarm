import { requireInt } from '@opticarm/core';
import { ARM_POSITION_MAX, ARM_POSITION_MIN } from './types.js';

export function parseArmPosition(value: unknown, label = 'arm position'): number {
  return requireInt(value, label, ARM_POSITION_MIN, ARM_POSITION_MAX);
}
