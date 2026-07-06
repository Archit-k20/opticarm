/**
 * Readiness snapshot for /health/ready.
 */

import { integrityCheck, readPragmas, type OpticarmDatabase } from './database.js';
import { isFullyMigrated } from './migrator.js';

export type HealthSnapshot = {
  readonly ok: boolean;
  readonly integrity: string;
  readonly foreignKeys: boolean;
  readonly journalMode: string;
  readonly migrated: boolean;
  readonly file: string;
};

export function snapshotHealth(handle: OpticarmDatabase): HealthSnapshot {
  const pragmas = readPragmas(handle);
  const integrity = integrityCheck(handle);
  const migrated = isFullyMigrated(handle);
  return {
    ok: integrity.ok && pragmas.foreignKeys && migrated,
    integrity: integrity.detail,
    foreignKeys: pragmas.foreignKeys,
    journalMode: pragmas.journalMode,
    migrated,
    file: handle.file,
  };
}
