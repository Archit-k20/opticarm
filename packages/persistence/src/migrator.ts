/**
 * Migration runner. Recorded in oa_migrations so a second start is a no-op.
 */

import { UnexpectedFailureError, type Instant } from '@opticarm/core';
import type { OpticarmDatabase } from './database.js';
import {
  MIGRATION_NAME as INITIAL_NAME,
  STATEMENTS as INITIAL_STATEMENTS,
} from './migrations/001_initial.js';

export type Migration = {
  readonly name: string;
  readonly statements: readonly string[];
};

export const MIGRATIONS: readonly Migration[] = Object.freeze([
  { name: INITIAL_NAME, statements: INITIAL_STATEMENTS },
]);

export type MigrationResult = {
  readonly applied: readonly string[];
  readonly skipped: readonly string[];
};

function ensureMigrationTable(handle: OpticarmDatabase): void {
  handle.raw.exec(
    `CREATE TABLE IF NOT EXISTS oa_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`,
  );
}

export function appliedMigrations(handle: OpticarmDatabase): readonly string[] {
  ensureMigrationTable(handle);
  const rows = handle.raw
    .prepare<[], { name: string }>('SELECT name FROM oa_migrations ORDER BY name')
    .all();
  return rows.map((row) => row.name);
}

export function migrate(handle: OpticarmDatabase, now: Instant): MigrationResult {
  ensureMigrationTable(handle);
  const already = new Set(appliedMigrations(handle));
  const applied: string[] = [];
  const skipped: string[] = [];

  for (const migration of MIGRATIONS) {
    if (already.has(migration.name)) {
      skipped.push(migration.name);
      continue;
    }
    const run = handle.raw.transaction(() => {
      for (const statement of migration.statements) {
        handle.raw.exec(statement);
      }
      handle.raw
        .prepare('INSERT INTO oa_migrations (name, applied_at) VALUES (?, ?)')
        .run(migration.name, now);
    });
    try {
      run();
    } catch (error: unknown) {
      throw new UnexpectedFailureError(`Migration "${migration.name}" failed`, {
        cause: error,
        details: { migration: migration.name },
      });
    }
    applied.push(migration.name);
  }

  return { applied, skipped };
}

export function isFullyMigrated(handle: OpticarmDatabase): boolean {
  const already = new Set(appliedMigrations(handle));
  return MIGRATIONS.every((migration) => already.has(migration.name));
}

export function pendingMigrations(handle: OpticarmDatabase): readonly string[] {
  const already = new Set(appliedMigrations(handle));
  return MIGRATIONS.filter((migration) => !already.has(migration.name)).map(
    (migration) => migration.name,
  );
}
