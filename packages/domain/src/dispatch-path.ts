import { NotFoundError, RuleViolationError, type TowerId } from '@opticarm/core';
import { hopsFrom } from './hop-chain.js';
import type { Hop } from './hop.js';
import type { Tower } from './tower.js';

function towerMap(towers: readonly Tower[]): ReadonlyMap<TowerId, Tower> {
  return new Map(towers.map((tower) => [tower.id, tower]));
}

export function findDispatchPath(
  origin: Tower,
  dest: Tower,
  towers: readonly Tower[],
  hops: readonly Hop[],
): readonly Hop[] {
  if (origin.id === dest.id) {
    throw new RuleViolationError('Dispatch origin and destination must differ');
  }
  if (dest.chainageKm <= origin.chainageKm) {
    throw new RuleViolationError('Dispatch requires increasing chainageKm');
  }
  const byId = towerMap(towers);
  const visited = new Set<TowerId>([origin.id]);
  const previous = new Map<TowerId, Hop>();
  const queue: TowerId[] = [origin.id];
  while (queue.length > 0) {
    const currentId = queue.shift();
    if (currentId === undefined) {
      break;
    }
    if (currentId === dest.id) {
      break;
    }
    const current = byId.get(currentId);
    if (current === undefined) {
      throw new NotFoundError('Tower on hop path is missing');
    }
    for (const hop of hopsFrom(hops, currentId)) {
      const next = byId.get(hop.toTowerId);
      if (next === undefined) {
        throw new NotFoundError('Hop destination tower is missing');
      }
      if (next.chainageKm <= current.chainageKm) {
        continue;
      }
      if (visited.has(next.id)) {
        continue;
      }
      visited.add(next.id);
      previous.set(next.id, hop);
      queue.push(next.id);
    }
  }
  if (!visited.has(dest.id)) {
    throw new RuleViolationError('No hop path from origin along increasing chainageKm');
  }
  const path: Hop[] = [];
  let cursor: TowerId = dest.id;
  while (cursor !== origin.id) {
    const hop = previous.get(cursor);
    if (hop === undefined) {
      throw new RuleViolationError('Dispatch requires at least one hop from origin');
    }
    path.unshift(hop);
    cursor = hop.fromTowerId;
  }
  if (path.length < 1) {
    throw new RuleViolationError('Dispatch requires at least one hop from origin');
  }
  return path;
}

export function towersOnPath(
  origin: Tower,
  path: readonly Hop[],
  towers: readonly Tower[],
): readonly Tower[] {
  const byId = towerMap(towers);
  const ordered: Tower[] = [origin];
  for (const hop of path) {
    const next = byId.get(hop.toTowerId);
    if (next === undefined) {
      throw new NotFoundError('Hop destination tower is missing');
    }
    ordered.push(next);
  }
  return ordered;
}
