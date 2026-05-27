/**
 * Configuration record shapes. Parsing lives in @opticarm/application.
 */

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal' | 'silent';
export type RuntimeEnv = 'development' | 'test' | 'production';

export type DatabaseConfig = {
  readonly file: string;
  readonly walEnabled: boolean;
  readonly busyTimeoutMs: number;
  readonly migrateOnStart: boolean;
};

export type ServerConfig = {
  readonly host: string;
  readonly port: number;
  readonly corsOrigins: readonly string[];
  readonly requestBodyLimitBytes: number;
};

export type SecurityConfig = {
  readonly cursorSecret: string;
  readonly hashIterations: number;
};

export type OpticarmConfig = {
  readonly environment: RuntimeEnv;
  readonly logLevel: LogLevel;
  readonly database: DatabaseConfig;
  readonly server: ServerConfig;
  readonly security: SecurityConfig;
};
