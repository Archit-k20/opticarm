import { afterEach, describe, expect, it } from 'vitest';
import { createTestApi, seedOpticarm, type SeededOpticarm } from '@opticarm/test-support';
import type { FastifyInstance } from 'fastify';

describe('HTTP telegraph routes', () => {
  let seeded: SeededOpticarm | undefined;
  let api: FastifyInstance | undefined;

  afterEach(async () => {
    if (api !== undefined) {
      await api.close();
      api = undefined;
    }
    if (seeded !== undefined) {
      await seeded.close();
      seeded = undefined;
    }
  });

  async function start(): Promise<{ env: SeededOpticarm; http: FastifyInstance }> {
    const env = await seedOpticarm();
    const http = await createTestApi(env.app);
    seeded = env;
    api = http;
    return { env, http };
  }

  function auth(env: SeededOpticarm) {
    return {
      authorization: `Bearer ${env.apiKey}`,
      'x-tenant-id': env.tenant.id,
    };
  }

  it('exposes unauthenticated health aliases', async () => {
    const { http } = await start();
    for (const url of ['/health', '/health/live', '/readiness', '/health/ready', '/version']) {
      expect((await http.inject({ method: 'GET', url })).statusCode).toBe(200);
    }
    expect((await http.inject({ method: 'GET', url: '/api/v1/health' })).statusCode).toBe(200);
  });

  it('lists seeded towers over HTTP', async () => {
    const { env, http } = await start();
    const response = await http.inject({
      method: 'GET',
      url: '/api/v1/towers',
      headers: auth(env),
    });
    expect(response.statusCode).toBe(200);
    const body = response.json() as { towers: { code: string }[] };
    expect(body.towers.map((tower) => tower.code)).toEqual(['LILLE', 'PARIS']);
  });

  it('sets arms on a tower', async () => {
    const { env, http } = await start();
    const response = await http.inject({
      method: 'POST',
      url: `/api/v1/towers/${env.lille.id}/arms`,
      headers: auth(env),
      payload: { upperPos: 3, lowerPos: 5 },
    });
    expect(response.statusCode).toBe(200);
    expect((response.json() as { arm: { upperPos: number } }).arm.upperPos).toBe(3);
  });

  it('records a signal from upper and lower positions', async () => {
    const { env, http } = await start();
    const response = await http.inject({
      method: 'POST',
      url: '/api/v1/signals',
      headers: auth(env),
      payload: { towerId: env.lille.id, upper: 3, lower: 5 },
    });
    expect(response.statusCode).toBe(201);
    expect((response.json() as { signal: { code: number } }).signal.code).toBe(29);
  });

  it('drafts dispatches relays and delivers a message', async () => {
    const { env, http } = await start();
    const created = await http.inject({
      method: 'POST',
      url: '/api/v1/messages',
      headers: auth(env),
      payload: { originId: env.lille.id, destId: env.paris.id, glyphs: [29, 8, 0] },
    });
    expect(created.statusCode).toBe(201);
    const messageId = (created.json() as { message: { id: string; checksum: number } }).message.id;
    expect((created.json() as { message: { checksum: number } }).message.checksum).toBe(37);
    expect(
      (
        await http.inject({
          method: 'POST',
          url: `/api/v1/messages/${messageId}/dispatch`,
          headers: auth(env),
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await http.inject({
          method: 'POST',
          url: `/api/v1/messages/${messageId}/relay`,
          headers: auth(env),
        })
      ).statusCode,
    ).toBe(200);
    const delivered = await http.inject({
      method: 'POST',
      url: `/api/v1/messages/${messageId}/deliver`,
      headers: auth(env),
    });
    expect((delivered.json() as { message: { status: string } }).message.status).toBe('delivered');
    const audit = await http.inject({ method: 'GET', url: '/api/v1/audit', headers: auth(env) });
    expect(audit.statusCode).toBe(200);
  });

  it('cancels a drafted message', async () => {
    const { env, http } = await start();
    const created = await http.inject({
      method: 'POST',
      url: '/api/v1/messages',
      headers: auth(env),
      payload: { originId: env.lille.id, destId: env.paris.id, glyphs: [4] },
    });
    const messageId = (created.json() as { message: { id: string } }).message.id;
    const cancelled = await http.inject({
      method: 'POST',
      url: `/api/v1/messages/${messageId}/cancel`,
      headers: auth(env),
    });
    expect((cancelled.json() as { message: { status: string } }).message.status).toBe('cancelled');
  });

  it('opens and clears a fog hold', async () => {
    const { env, http } = await start();
    const opened = await http.inject({
      method: 'POST',
      url: `/api/v1/towers/${env.lille.id}/fog-holds`,
      headers: auth(env),
      payload: { reason: 'morning fog' },
    });
    expect(opened.statusCode).toBe(201);
    const holdId = (opened.json() as { fogHold: { id: string } }).fogHold.id;
    expect(holdId.startsWith('fog_')).toBe(true);
    const cleared = await http.inject({
      method: 'POST',
      url: `/api/v1/fog-holds/${holdId}/clear`,
      headers: auth(env),
    });
    expect((cleared.json() as { fogHold: { status: string } }).fogHold.status).toBe('cleared');
  });

  it('returns unexpected_failure for unmapped errors', async () => {
    const { http } = await start();
    const response = await http.inject({ method: 'GET', url: '/api/v1/no-such-route' });
    expect(response.statusCode).toBe(404);
    const body = JSON.stringify(response.json());
    expect(body.includes('unexpected_failure') || body.includes('not_found')).toBe(true);
  });

  it('rejects missing bearer auth', async () => {
    const { http } = await start();
    const response = await http.inject({ method: 'GET', url: '/api/v1/towers' });
    expect(response.statusCode).toBe(401);
  });
});
