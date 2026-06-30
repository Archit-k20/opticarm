import { parseDistanceKm } from './distance.js';

export function hopDelayMin(distanceKm: number): number {
  return Math.trunc((parseDistanceKm(distanceKm) * 3) / 10) + 1;
}
