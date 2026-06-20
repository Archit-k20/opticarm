import { requireInt } from '@opticarm/core';
import { DISTANCE_KM_MAX, DISTANCE_KM_MIN } from './types.js';

export function parseDistanceKm(value: unknown, label = 'distanceKm'): number {
  return requireInt(value, label, DISTANCE_KM_MIN, DISTANCE_KM_MAX);
}
