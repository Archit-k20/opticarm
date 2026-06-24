import { RuleViolationError, type TowerId } from '@opticarm/core';
import { towerBetween } from './hop-chain.js';
import { towersOnPath } from './dispatch-path.js';
import { isOpenFogHold, type FogHold } from './fog-hold.js';
import type { Hop } from './hop.js';
import type { Tower } from './tower.js';

export function openFogTowerIds(holds: readonly FogHold[]): ReadonlySet<TowerId> {
  return new Set(holds.filter(isOpenFogHold).map((hold) => hold.towerId));
}

export function assertLineClearOfFog(
  origin: Tower,
  dest: Tower,
  path: readonly Hop[],
  towers: readonly Tower[],
  holds: readonly FogHold[],
): void {
  const fogged = openFogTowerIds(holds);
  const blocked: Tower[] = [
    ...towersOnPath(origin, path, towers),
    ...towerBetween(origin, dest, towers),
  ];
  for (const tower of blocked) {
    if (fogged.has(tower.id)) {
      throw new RuleViolationError('Open fog hold blocks dispatch on this line', {
        details: { towerId: tower.id, towerCode: tower.code },
      });
    }
  }
}
