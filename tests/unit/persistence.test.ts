import { afterEach, describe, expect, it } from 'vitest';
import { createTestApp } from '@opticarm/test-support';
import { STORAGE_LABELS } from '@opticarm/domain';

describe('persistence', () => {
  let close: (() => Promise<void>) | undefined;

  afterEach(async () => {
    if (close !== undefined) {
      await close();
      close = undefined;
    }
  });

  it('applies the initial migration once', async () => {
    const harness = createTestApp();
    close = () => harness.close();
    const first = harness.app.migrate();
    expect(first.skipped).toContain('001_initial');
    const tables = harness.app.database.raw
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as { name: string }[];
    const names = tables.map((row) => row.name);
    expect(names).toContain(STORAGE_LABELS.towers);
    expect(names).toContain(STORAGE_LABELS.hops);
    expect(names).toContain(STORAGE_LABELS.messages);
    expect(names).toContain(STORAGE_LABELS.fogHolds);
  });

  it('enforces unique tower chainage per tenant', async () => {
    const harness = createTestApp();
    close = () => harness.close();
    const bootstrap = await harness.app.auth.bootstrap({
      code: 'NORD',
      name: 'Nord',
      locality: 'France',
      adminEmail: 'admin@opticarm.test',
      adminName: 'Admin',
    });
    const principal = await harness.app.auth.authenticate(bootstrap.apiKey, bootstrap.tenantId);
    await harness.app.towers.createTower(principal, {
      code: 'LILLE',
      name: 'Lille',
      locality: 'Lille',
      chainageKm: 0,
    });
    await expect(
      harness.app.towers.createTower(principal, {
        code: 'DOUAI',
        name: 'Douai',
        locality: 'Douai',
        chainageKm: 0,
      }),
    ).rejects.toThrow();
  });

  it('enforces unique hop pairs', async () => {
    const harness = createTestApp();
    close = () => harness.close();
    const bootstrap = await harness.app.auth.bootstrap({
      code: 'NORD',
      name: 'Nord',
      locality: 'France',
      adminEmail: 'admin@opticarm.test',
      adminName: 'Admin',
    });
    const principal = await harness.app.auth.authenticate(bootstrap.apiKey, bootstrap.tenantId);
    const lille = await harness.app.towers.createTower(principal, {
      code: 'LILLE',
      name: 'Lille',
      locality: 'Lille',
      chainageKm: 0,
    });
    const paris = await harness.app.towers.createTower(principal, {
      code: 'PARIS',
      name: 'Paris',
      locality: 'Paris',
      chainageKm: 230,
    });
    await harness.app.hops.create(principal, {
      fromTowerId: lille.id,
      toTowerId: paris.id,
      distanceKm: 230,
    });
    await expect(
      harness.app.hops.create(principal, {
        fromTowerId: lille.id,
        toTowerId: paris.id,
        distanceKm: 200,
      }),
    ).rejects.toThrow();
  });
});
