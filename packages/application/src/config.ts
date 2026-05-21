/**
 * Configuration loading from process.env.
 */

import { requireEnum, ValidationError, type OpticarmConfig, type LogLevel } from '@opticarm/core';

export type EnvSource = Readonly<Record<string, string | undefined>>;

const LOG_LEVELS: readonly LogLevel[] = [
  'trace',
  'debug',
  'info',
  'warn',
  'error',
  'fatal',
  'silent',
];

const ENVIRONMENTS = ['development', 'test', 'production'] as const;

function readInt(env: EnvSource, key: string, fallback: number, min: number, max: number): number {
  const raw = env[key];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed)) {
    throw new ValidationError(`${key} must be an integer`, { details: { key, value: raw } });
  }
  if (parsed < min || parsed > max) {
    throw new ValidationError(`${key} must be between ${min} and ${max}`, {
      details: { key, value: parsed, min, max },
    });
  }
  return parsed;
}

function readBool(env: EnvSource, key: string, fallback: boolean): boolean {
  const raw = env[key];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  throw new ValidationError(`${key} must be a boolean`, { details: { key, value: raw } });
}

function readString(env: EnvSource, key: string, fallback: string): string {
  const raw = env[key];
  return raw === undefined || raw.trim() === '' ? fallback : raw.trim();
}

function readList(env: EnvSource, key: string, fallback: readonly string[]): readonly string[] {
  const raw = env[key];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

export function loadConfig(env: EnvSource = process.env): OpticarmConfig {
  const cursorSecret = readString(env, 'OA_CURSOR_SECRET', 'opticarm-development-cursor-secret');
  if (cursorSecret.length < 16) {
    throw new ValidationError('OA_CURSOR_SECRET must be at least 16 characters', {
      details: { length: cursorSecret.length },
    });
  }
  return {
    environment: requireEnum(readString(env, 'NODE_ENV', 'development'), 'NODE_ENV', ENVIRONMENTS),
    logLevel: requireEnum(readString(env, 'OA_LOG_LEVEL', 'info'), 'OA_LOG_LEVEL', LOG_LEVELS),
    database: {
      file: readString(env, 'OA_DB_FILE', './data/opticarm.sqlite'),
      walEnabled: readBool(env, 'OA_DB_WAL', true),
      busyTimeoutMs: readInt(env, 'OA_DB_BUSY_TIMEOUT_MS', 5000, 0, 120_000),
      migrateOnStart: readBool(env, 'OA_DB_MIGRATE_ON_START', true),
    },
    server: {
      host: readString(env, 'OA_HOST', '127.0.0.1'),
      port: readInt(env, 'OA_PORT', 8803, 0, 65_535),
      corsOrigins: readList(env, 'OA_CORS_ORIGINS', ['http://localhost:5173']),
      requestBodyLimitBytes: readInt(env, 'OA_BODY_LIMIT_BYTES', 1_048_576, 1024, 33_554_432),
    },
    security: {
      cursorSecret,
      hashIterations: readInt(env, 'OA_HASH_ITERATIONS', 60_000, 1_000, 1_000_000),
    },
  };
}

export function testConfig(overrides: Partial<OpticarmConfig> = {}): OpticarmConfig {
  const base = loadConfig({
    NODE_ENV: 'test',
    OA_LOG_LEVEL: 'silent',
    OA_DB_FILE: ':memory:',
    OA_DB_WAL: 'false',
    OA_CURSOR_SECRET: 'opticarm-test-cursor-secret',
    OA_HASH_ITERATIONS: '1000',
  });
  return {
    ...base,
    ...overrides,
    database: { ...base.database, ...overrides.database },
    server: { ...base.server, ...overrides.server },
    security: { ...base.security, ...overrides.security },
  };
}

export function describeConfig(
  config: OpticarmConfig,
): Readonly<Record<string, string | number | boolean>> {
  return {
    environment: config.environment,
    logLevel: config.logLevel,
    databaseFile: config.database.file,
    databaseWal: config.database.walEnabled,
    host: config.server.host,
    port: config.server.port,
  };
}
