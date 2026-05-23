/**
 * Health and readiness.
 */

import type { Instant } from '@opticarm/core';
import { snapshotHealth, type OpticarmDatabase } from '@opticarm/persistence';
import type { AppContext } from '../context.js';
import { describeConfig } from '../config.js';

export type HealthService = {
  live(): { readonly ok: true; readonly startedAt: Instant };
  ready(): ReturnType<typeof snapshotHealth> & {
    readonly config: ReturnType<typeof describeConfig>;
  };
};

export function createHealthService(
  ctx: AppContext,
  database: OpticarmDatabase,
  startedAt: Instant,
): HealthService {
  return {
    live() {
      return { ok: true, startedAt };
    },
    ready() {
      return { ...snapshotHealth(database), config: describeConfig(ctx.config) };
    },
  };
}
