import type { TowerId } from '@opticarm/core';
import type { Hop } from './hop.js';
import type { Tower } from './tower.js';

export function hopsFrom(hops: readonly Hop[], fromTowerId: TowerId): readonly Hop[] {
  return hops.filter((hop) => hop.fromTowerId === fromTowerId);
}

export function towersByIncreasingChainage(towers: readonly Tower[]): readonly Tower[] {
  return [...towers].sort((left, right) => left.chainageKm - right.chainageKm);
}

export function towerBetween(
  origin: Tower,
  dest: Tower,
  towers: readonly Tower[],
): readonly Tower[] {
  return towers.filter(
    (tower) => tower.chainageKm > origin.chainageKm && tower.chainageKm < dest.chainageKm,
  );
}
