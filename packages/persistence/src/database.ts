/**
 * SQLite connection management for Opticarm.
 *
 * Foreign keys are forced on. WAL is used for file databases. Statement
 * handles are cached for the life of the connection because better-sqlite3
 * on Node 24 aborts if a Statement destructor races with isolate resets.
 */

import SQLite from 'better-sqlite3';
import { Kysely, SqliteDialect } from 'kysely';
import { UnexpectedFailureError, type DatabaseConfig } from '@opticarm/core';
import type { Database } from './schema.js';

export const BUSY_TIMEOUT_MS = 5000;

const RETAINED_DATABASES_KEY = Symbol.for('opticarm.sqlite.retained-databases');

function retainedDatabases(): SQLite.Database[] {
  const holder = globalThis as typeof globalThis & {
    [RETAINED_DATABASES_KEY]?: SQLite.Database[];
  };
  holder[RETAINED_DATABASES_KEY] ??= [];
  return holder[RETAINED_DATABASES_KEY];
}

export type OpticarmDatabase = {
  readonly db: Kysely<Database>;
  readonly raw: SQLite.Database;
  readonly file: string;
  close(): Promise<void>;
};

export type OpenOptions = {
  readonly file: string;
  readonly walEnabled?: boolean;
  readonly busyTimeoutMs?: number;
  readonly readonly?: boolean;
};

function isMemory(file: string): boolean {
  return file === ':memory:' || file.startsWith('file::memory:');
}

const RETAINED_HANDLES = new Set<SQLite.Database>();

export function retainedConnectionCount(): number {
  return RETAINED_HANDLES.size;
}

function withStatementCache(raw: SQLite.Database): SQLite.Database {
  const cache = new Map<string, SQLite.Statement>();
  const compile = raw.prepare.bind(raw);

  Object.defineProperty(raw, 'prepare', {
    configurable: true,
    value: function prepare(sql: string): SQLite.Statement {
      const cached = cache.get(sql);
      if (cached !== undefined) {
        return cached;
      }
      const statement = compile(sql);
      cache.set(sql, statement);
      return statement;
    },
  });

  return raw;
}

function runPragma(raw: SQLite.Database, source: string): unknown {
  const statement = raw.prepare(`PRAGMA ${source}`);
  if (!statement.reader) {
    statement.run();
    return undefined;
  }
  const first = statement.get() as Record<string, unknown> | undefined;
  return first === undefined ? undefined : Object.values(first)[0];
}

export function readPragma(handle: OpticarmDatabase, source: string): unknown {
  return runPragma(handle.raw, source);
}

export function openDatabase(options: OpenOptions): OpticarmDatabase {
  let raw: SQLite.Database;
  try {
    raw = new SQLite(options.file, options.readonly === true ? { readonly: true } : {});
  } catch (error: unknown) {
    throw new UnexpectedFailureError(`Unable to open SQLite database at "${options.file}"`, {
      cause: error,
      details: { file: options.file },
    });
  }

  const busyTimeout = options.busyTimeoutMs ?? BUSY_TIMEOUT_MS;
  RETAINED_HANDLES.add(raw);
  withStatementCache(raw);

  runPragma(raw, 'foreign_keys = ON');
  runPragma(raw, `busy_timeout = ${busyTimeout}`);
  if ((options.walEnabled ?? true) && !isMemory(options.file)) {
    runPragma(raw, 'journal_mode = WAL');
  }
  runPragma(raw, 'synchronous = NORMAL');

  const db = new Kysely<Database>({ dialect: new SqliteDialect({ database: raw }) });
  retainedDatabases().push(raw);

  let closed = false;

  return {
    db,
    raw,
    file: options.file,
    async close(): Promise<void> {
      if (closed) {
        return;
      }
      closed = true;
      await db.destroy();
      if (raw.open) {
        raw.close();
      }
    },
  };
}

export function openFromConfig(config: DatabaseConfig): OpticarmDatabase {
  return openDatabase({
    file: config.file,
    walEnabled: config.walEnabled,
    busyTimeoutMs: config.busyTimeoutMs,
  });
}

export type PragmaSnapshot = {
  readonly foreignKeys: boolean;
  readonly journalMode: string;
  readonly busyTimeoutMs: number;
};

export function readPragmas(handle: OpticarmDatabase): PragmaSnapshot {
  const foreignKeys = runPragma(handle.raw, 'foreign_keys');
  const journalMode = runPragma(handle.raw, 'journal_mode');
  const busyTimeout = runPragma(handle.raw, 'busy_timeout');
  return {
    foreignKeys: Number(foreignKeys) === 1,
    journalMode: String(journalMode),
    busyTimeoutMs: Number(busyTimeout),
  };
}

export function integrityCheck(handle: OpticarmDatabase): { ok: boolean; detail: string } {
  const result = runPragma(handle.raw, 'integrity_check');
  const detail = String(result);
  return { ok: detail === 'ok', detail };
}
