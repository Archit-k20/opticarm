import { ConflictError, type HopId, type TowerId } from '@opticarm/core';
import type { Hop } from './hop.js';

export function assertHopPairAvailable(
  fromTowerId: TowerId,
  toTowerId: TowerId,
  existing: readonly Hop[],
  ignoreId?: HopId,
): void {
  const clash = existing.find(
    (hop) => hop.id !== ignoreId && hop.fromTowerId === fromTowerId && hop.toTowerId === toTowerId,
  );
  if (clash !== undefined) {
    throw new ConflictError('Hop pair is already registered', {
      details: { fromTowerId, toTowerId },
    });
  }
}
