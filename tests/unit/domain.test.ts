import { describe, expect, it } from 'vitest';
import {
  CapacityError,
  IllegalTransitionError,
  RuleViolationError,
  parseInstant,
} from '@opticarm/core';
import {
  assertFogCapacity,
  assertHopPairAvailable,
  assertLineClearOfFog,
  cancelMessage,
  createFogHold,
  createHop,
  createMessage,
  createTenant,
  createTower,
  deliverMessage,
  dispatchMessage,
  findDispatchPath,
  relayMessage,
} from '@opticarm/domain';

const now = parseInstant('2026-03-21T09:00:00.000Z');

function line() {
  const tenant = createTenant({
    draft: { code: 'NORD', name: 'Nord', locality: 'France' },
    now,
  });
  const lille = createTower({
    tenantId: tenant.id,
    draft: { code: 'LILLE', name: 'Lille', locality: 'Lille', chainageKm: 0 },
    now,
  });
  const arras = createTower({
    tenantId: tenant.id,
    draft: { code: 'ARRAS', name: 'Arras', locality: 'Arras', chainageKm: 100 },
    now,
  });
  const paris = createTower({
    tenantId: tenant.id,
    draft: { code: 'PARIS', name: 'Paris', locality: 'Paris', chainageKm: 230 },
    now,
  });
  const hopLP = createHop({
    tenantId: tenant.id,
    from: lille,
    to: paris,
    distanceKm: 230,
    now,
  });
  const hopLA = createHop({
    tenantId: tenant.id,
    from: lille,
    to: arras,
    distanceKm: 100,
    now,
  });
  const hopAP = createHop({
    tenantId: tenant.id,
    from: arras,
    to: paris,
    distanceKm: 130,
    now,
  });
  return { tenant, lille, arras, paris, hopLP, hopLA, hopAP };
}

describe('optical telegraph domain', () => {
  it('creates a hop with delay 70 for 230 km', () => {
    const { hopLP } = line();
    expect(hopLP.delayMin).toBe(70);
  });

  it('rejects a hop that does not increase chainage', () => {
    const { tenant, lille, paris } = line();
    expect(() =>
      createHop({ tenantId: tenant.id, from: paris, to: lille, distanceKm: 230, now }),
    ).toThrow(RuleViolationError);
  });

  it('rejects a duplicate hop pair', () => {
    const { lille, paris, hopLP } = line();
    expect(() => assertHopPairAvailable(lille.id, paris.id, [hopLP])).toThrow();
  });

  it('stores glyphs and checksum 37 on a drafted message', () => {
    const { tenant, lille, paris } = line();
    const message = createMessage({
      tenantId: tenant.id,
      origin: lille,
      dest: paris,
      glyphs: [29, 8, 0],
      now,
    });
    expect(message.checksum).toBe(37);
    expect(message.status).toBe('drafted');
  });

  it('walks drafted to dispatched to relayed to delivered', () => {
    const { tenant, lille, paris } = line();
    const drafted = createMessage({
      tenantId: tenant.id,
      origin: lille,
      dest: paris,
      glyphs: [29],
      now,
    });
    const dispatched = dispatchMessage(drafted, now);
    const relayed = relayMessage(dispatched, now);
    const delivered = deliverMessage(relayed, now);
    expect(delivered.status).toBe('delivered');
  });

  it('cancels a drafted message', () => {
    const { tenant, lille, paris } = line();
    const drafted = createMessage({
      tenantId: tenant.id,
      origin: lille,
      dest: paris,
      glyphs: [1],
      now,
    });
    expect(cancelMessage(drafted, now).status).toBe('cancelled');
  });

  it('cancels a dispatched message', () => {
    const { tenant, lille, paris } = line();
    const drafted = createMessage({
      tenantId: tenant.id,
      origin: lille,
      dest: paris,
      glyphs: [1],
      now,
    });
    expect(cancelMessage(dispatchMessage(drafted, now), now).status).toBe('cancelled');
  });

  it('refuses to cancel a relayed message', () => {
    const { tenant, lille, paris } = line();
    const drafted = createMessage({
      tenantId: tenant.id,
      origin: lille,
      dest: paris,
      glyphs: [1],
      now,
    });
    const relayed = relayMessage(dispatchMessage(drafted, now), now);
    expect(() => cancelMessage(relayed, now)).toThrow(IllegalTransitionError);
  });

  it('finds a direct hop path from Lille to Paris', () => {
    const { lille, paris, hopLP, arras } = line();
    const path = findDispatchPath(lille, paris, [lille, arras, paris], [hopLP]);
    expect(path).toHaveLength(1);
    expect(path[0]?.id).toBe(hopLP.id);
  });

  it('requires at least one hop', () => {
    const { lille, paris, arras } = line();
    expect(() => findDispatchPath(lille, paris, [lille, arras, paris], [])).toThrow(
      RuleViolationError,
    );
  });

  it('blocks dispatch when origin has open fog', () => {
    const { tenant, lille, paris, hopLP, arras } = line();
    const hold = createFogHold({
      tenantId: tenant.id,
      towerId: lille.id,
      reason: 'fog on the Lys',
      now,
    });
    expect(() =>
      assertLineClearOfFog(lille, paris, [hopLP], [lille, arras, paris], [hold]),
    ).toThrow(RuleViolationError);
  });

  it('blocks dispatch when an intermediate tower has open fog', () => {
    const { tenant, lille, paris, hopLP, arras } = line();
    const hold = createFogHold({
      tenantId: tenant.id,
      towerId: arras.id,
      reason: 'fog on the Scarpe',
      now,
    });
    expect(() =>
      assertLineClearOfFog(lille, paris, [hopLP], [lille, arras, paris], [hold]),
    ).toThrow(RuleViolationError);
  });

  it('rejects a second open fog hold on the same tower', () => {
    const { tenant, lille } = line();
    const open = createFogHold({
      tenantId: tenant.id,
      towerId: lille.id,
      reason: 'morning fog',
      now,
    });
    expect(() => assertFogCapacity([open])).toThrow(CapacityError);
  });
});
