/** Application facade. HTTP and CLI talk only to this object. */

import {
  randomIdProvider,
  wallClock,
  type Clock,
  type OpticarmConfig,
  type IdProvider,
} from '@opticarm/core';
import {
  createUnitOfWork,
  migrate,
  openFromConfig,
  type OpticarmDatabase,
  type MigrationResult,
  type UnitOfWork,
} from '@opticarm/persistence';
import { loadConfig } from './config.js';
import type { AppContext } from './context.js';
import { createArmService, type ArmService } from './services/arm-service.js';
import { createAuditService, type AuditService } from './services/audit-service.js';
import { createAuthService, type AuthService } from './services/auth-service.js';
import { createFogService, type FogService } from './services/fog-service.js';
import { createHealthService, type HealthService } from './services/health-service.js';
import { createHopService, type HopService } from './services/hop-service.js';
import { createMessageService, type MessageService } from './services/message-service.js';
import { createSignalService, type SignalService } from './services/signal-service.js';
import { createTowerService, type TowerService } from './services/tower-service.js';

export type OpticarmApp = {
  readonly config: OpticarmConfig;
  readonly clock: Clock;
  readonly ids: IdProvider;
  readonly uow: UnitOfWork;
  readonly database: OpticarmDatabase;
  readonly auth: AuthService;
  readonly towers: TowerService;
  readonly arms: ArmService;
  readonly signals: SignalService;
  readonly hops: HopService;
  readonly messages: MessageService;
  readonly fog: FogService;
  readonly audit: AuditService;
  readonly health: HealthService;
  migrate(): MigrationResult;
  close(): Promise<void>;
};

export type CreateAppOptions = {
  readonly config?: OpticarmConfig;
  readonly clock?: Clock;
  readonly ids?: IdProvider;
  readonly migrateOnStart?: boolean;
};

export function createApp(options: CreateAppOptions = {}): OpticarmApp {
  const config = options.config ?? loadConfig();
  const clock = options.clock ?? wallClock;
  const ids = options.ids ?? randomIdProvider;
  const startedAt = clock.now();
  const database = openFromConfig(config.database);
  const uow = createUnitOfWork(database.db);
  const ctx: AppContext = { clock, ids, config, uow };
  if (options.migrateOnStart ?? config.database.migrateOnStart) {
    migrate(database, startedAt);
  }
  return {
    config,
    clock,
    ids,
    uow,
    database,
    auth: createAuthService(ctx),
    towers: createTowerService(ctx),
    arms: createArmService(ctx),
    signals: createSignalService(ctx),
    hops: createHopService(ctx),
    messages: createMessageService(ctx),
    fog: createFogService(ctx),
    audit: createAuditService(ctx),
    health: createHealthService(ctx, database, startedAt),
    migrate: () => migrate(database, clock.now()),
    close: async () => database.close(),
  };
}
