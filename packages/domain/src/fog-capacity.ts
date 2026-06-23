import { CapacityError } from '@opticarm/core';
import { isOpenFogHold, type FogHold } from './fog-hold.js';

export function assertFogCapacity(existing: readonly FogHold[]): void {
  if (existing.some(isOpenFogHold)) {
    throw new CapacityError('A tower may have only one open fog hold');
  }
}
