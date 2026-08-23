import { afterEach, describe, expect, it } from 'vitest';
import { CapacityError, ForbiddenError, RuleViolationError } from '@opticarm/core';
import { loadConfig, testConfig } from '@opticarm/application';
import { seedOpticarm, type SeededOpticarm } from '@opticarm/test-support';

describe('application telegraph services', () => {
  let seeded: SeededOpticarm | undefined;

  afterEach(async () => {
    if (seeded !== undefined) {
      await seeded.close();
      seeded = undefined;
    }
  });

  it('seeds Lille and Paris with hop delay 70 and no message or fog', async () => {
    seeded = await seedOpticarm();
    expect(seeded.lille.chainageKm).toBe(0);
    expect(seeded.paris.chainageKm).toBe(230);
    expect(seeded.hop.distanceKm).toBe(230);
    expect(seeded.hop.delayMin).toBe(70);
    expect(await seeded.app.uow.repositories.listMessages(seeded.principal.tenantId)).toEqual([]);
    expect(await seeded.app.uow.repositories.listFogHolds(seeded.principal.tenantId)).toEqual([]);
    expect(seeded.lille.id.startsWith('tow_')).toBe(true);
  });

  it('dispatches relays and delivers a checksummed message', async () => {
    seeded = await seedOpticarm();
    const { app, principal, lille, paris } = seeded;
    const drafted = await app.messages.create(principal, {
      originId: lille.id,
      destId: paris.id,
      glyphs: [29, 8, 0],
    });
    expect(drafted.checksum).toBe(37);
    const dispatched = await app.messages.dispatch(principal, drafted.id);
    expect(dispatched.status).toBe('dispatched');
    const relayed = await app.messages.relay(principal, drafted.id);
    expect(relayed.status).toBe('relayed');
    const delivered = await app.messages.deliver(principal, drafted.id);
    expect(delivered.status).toBe('delivered');
  });

  it('records a signal glyph 29 and sets the arms', async () => {
    seeded = await seedOpticarm();
    const signal = await seeded.app.signals.record(seeded.principal, {
      towerId: seeded.lille.id,
      upperPos: 3,
      lowerPos: 5,
    });
    expect(signal.code).toBe(29);
    const arm = await seeded.app.towers.getArm(seeded.principal, seeded.lille.id);
    expect(arm.upperPos).toBe(3);
    expect(arm.lowerPos).toBe(5);
  });

  it('blocks dispatch when origin fog is open', async () => {
    seeded = await seedOpticarm();
    await seeded.app.fog.open(seeded.principal, seeded.lille.id, 'fog bank');
    const drafted = await seeded.app.messages.create(seeded.principal, {
      originId: seeded.lille.id,
      destId: seeded.paris.id,
      glyphs: [1],
    });
    await expect(seeded.app.messages.dispatch(seeded.principal, drafted.id)).rejects.toBeInstanceOf(
      RuleViolationError,
    );
  });

  it('rejects a second open fog hold on the same tower', async () => {
    seeded = await seedOpticarm();
    await seeded.app.fog.open(seeded.principal, seeded.paris.id, 'first');
    await expect(
      seeded.app.fog.open(seeded.principal, seeded.paris.id, 'second'),
    ).rejects.toBeInstanceOf(CapacityError);
  });

  it('lets a stationnaire set arms but not create towers', async () => {
    seeded = await seedOpticarm();
    const created = await seeded.app.auth.createUser(seeded.principal, {
      email: 'station@opticarm.test',
      displayName: 'Stationnaire',
      role: 'stationnaire',
    });
    const station = await seeded.app.auth.authenticate(created.apiKey, seeded.tenant.id);
    const arm = await seeded.app.arms.setArms(station, seeded.lille.id, {
      upperPos: 1,
      lowerPos: 2,
    });
    expect(arm.upperPos).toBe(1);
    await expect(
      seeded.app.towers.createTower(station, {
        code: 'CALAIS',
        name: 'Calais',
        locality: 'Calais',
        chainageKm: 50,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('lets an inspector open fog but not draft messages', async () => {
    seeded = await seedOpticarm();
    const created = await seeded.app.auth.createUser(seeded.principal, {
      email: 'inspect@opticarm.test',
      displayName: 'Inspector',
      role: 'inspector',
    });
    const inspector = await seeded.app.auth.authenticate(created.apiKey, seeded.tenant.id);
    const hold = await seeded.app.fog.open(inspector, seeded.lille.id, 'inspection fog');
    expect(hold.status).toBe('open');
    await expect(
      seeded.app.messages.create(inspector, {
        originId: seeded.lille.id,
        destId: seeded.paris.id,
        glyphs: [2],
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('lets a director create hops but not set arms', async () => {
    seeded = await seedOpticarm();
    const created = await seeded.app.auth.createUser(seeded.principal, {
      email: 'director@opticarm.test',
      displayName: 'Director',
      role: 'director',
    });
    const director = await seeded.app.auth.authenticate(created.apiKey, seeded.tenant.id);
    const calais = await seeded.app.towers.createTower(director, {
      code: 'CALAIS',
      name: 'Calais',
      locality: 'Calais',
      chainageKm: 40,
    });
    expect(calais.chainageKm).toBe(40);
    await expect(
      seeded.app.arms.setArms(director, seeded.lille.id, { upperPos: 2, lowerPos: 2 }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('keeps readonly from writing fog', async () => {
    seeded = await seedOpticarm();
    const created = await seeded.app.auth.createUser(seeded.principal, {
      email: 'read@opticarm.test',
      displayName: 'Reader',
      role: 'readonly',
    });
    const reader = await seeded.app.auth.authenticate(created.apiKey, seeded.tenant.id);
    await expect(
      seeded.app.fog.open(reader, seeded.lille.id, 'should fail'),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('uses 1000 hash iterations in test config and 60000 by default', () => {
    expect(testConfig().security.hashIterations).toBe(1000);
    expect(
      loadConfig({ OA_CURSOR_SECRET: 'opticarm-development-cursor-secret' }).security
        .hashIterations,
    ).toBe(60_000);
  });
});
