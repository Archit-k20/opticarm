/**
 * Shared test clocks, configs, and sequential ids.
 */

import { createFrozenClock, createSequentialIds, parseInstant, type Instant } from '@opticarm/core';
import { testConfig, type OpticarmConfig } from '@opticarm/application';

export const FIXED_NOW: Instant = parseInstant('2026-03-21T09:00:00.000Z');

export function fixtureConfig(overrides: Partial<OpticarmConfig> = {}): OpticarmConfig {
  return testConfig(overrides);
}

export function sequentialIds(seed = 'test') {
  return createSequentialIds(seed);
}

export function frozenClock(now: Instant = FIXED_NOW) {
  return createFrozenClock(now);
}
