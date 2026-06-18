import { requireInt } from '@opticarm/core';
import { CHAINAGE_KM_MAX, CHAINAGE_KM_MIN } from './types.js';

export function parseChainageKm(value: unknown, label = 'chainageKm'): number {
  return requireInt(value, label, CHAINAGE_KM_MIN, CHAINAGE_KM_MAX);
}
