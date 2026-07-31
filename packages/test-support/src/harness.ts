/** Application harness: migrated in-memory Opticarm with a frozen clock. */

import { createApp, type OpticarmApp } from '@opticarm/application';
import type { Principal } from '@opticarm/identity';
import type { Hop, Tenant, Tower } from '@opticarm/domain';
import { fixtureConfig, frozenClock, sequentialIds } from './fixtures.js';

export type TestApp = {
  readonly app: OpticarmApp;
  readonly clock: ReturnType<typeof frozenClock>;
  close(): Promise<void>;
};

export function createTestApp(): TestApp {
  const clock = frozenClock();
  const app = createApp({ config: fixtureConfig(), clock, ids: sequentialIds('test') });
  return {
    app,
    clock,
    async close() {
      await app.close();
    },
  };
}

export type SeededOpticarm = {
  readonly app: OpticarmApp;
  readonly clock: ReturnType<typeof frozenClock>;
  readonly principal: Principal;
  readonly tenant: Tenant;
  readonly apiKey: string;
  readonly lille: Tower;
  readonly paris: Tower;
  readonly hop: Hop;
  close(): Promise<void>;
};

export async function seedOpticarm(): Promise<SeededOpticarm> {
  const harness = createTestApp();
  const { app, clock } = harness;
  const bootstrap = await app.auth.bootstrap({
    code: 'NORD',
    name: 'Ligne du Nord',
    locality: 'Lille to Paris',
    adminEmail: 'admin@opticarm.test',
    adminName: 'Line Admin',
  });
  const principal = await app.auth.authenticate(bootstrap.apiKey, bootstrap.tenantId);
  const lille = await app.towers.createTower(principal, {
    code: 'LILLE',
    name: 'Lille',
    locality: 'Lille',
    chainageKm: 0,
  });
  const paris = await app.towers.createTower(principal, {
    code: 'PARIS',
    name: 'Paris',
    locality: 'Paris',
    chainageKm: 230,
  });
  const hop = await app.hops.create(principal, {
    fromTowerId: lille.id,
    toTowerId: paris.id,
    distanceKm: 230,
  });
  const tenant = await app.uow.repositories.findTenantById(principal.tenantId);
  if (tenant === undefined) {
    throw new Error('seed tenant missing');
  }
  return {
    app,
    clock,
    principal,
    tenant,
    apiKey: bootstrap.apiKey,
    lille,
    paris,
    hop,
    async close() {
      await harness.close();
    },
  };
}
