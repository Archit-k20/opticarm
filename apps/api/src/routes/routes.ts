/** HTTP routes. Every handler delegates to the application facade. */

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { OpticarmApp } from '@opticarm/application';
import { ROUTE_LABELS, messageActionPath, towerArmsPath, towerFogPath } from '@opticarm/domain';
import { requirePrincipal } from '../context.js';

const role = z.enum(['admin', 'director', 'stationnaire', 'inspector', 'readonly']);
const armBody = z.object({
  upperPos: z.number().int(),
  lowerPos: z.number().int(),
});

export function registerHealthRoutes(app: OpticarmApp, instance: FastifyInstance): void {
  instance.get('/health', async () => app.health.live());
  instance.get('/health/live', async () => app.health.live());
  instance.get('/readiness', async () => app.health.ready());
  instance.get('/health/ready', async () => app.health.ready());
  instance.get('/version', async () => ({ version: '1.0.0' }));
}

export function registerAppRoutes(app: OpticarmApp, instance: FastifyInstance): void {
  instance.post('/tenants/bootstrap', async (request, reply) => {
    const body = z
      .object({
        code: z.string(),
        name: z.string(),
        locality: z.string(),
        adminEmail: z.string(),
        adminName: z.string(),
      })
      .parse(request.body);
    return reply.status(201).send(await app.auth.bootstrap(body));
  });

  instance.get('/users', async (request) => {
    const principal = await requirePrincipal(app, request);
    return { users: await app.auth.listUsers(principal) };
  });

  instance.post('/users', async (request, reply) => {
    const principal = await requirePrincipal(app, request);
    const body = z.object({ email: z.string(), displayName: z.string(), role }).parse(request.body);
    return reply.status(201).send(await app.auth.createUser(principal, body));
  });

  instance.post(ROUTE_LABELS.towers, async (request, reply) => {
    const principal = await requirePrincipal(app, request);
    const body = z
      .object({
        code: z.string(),
        name: z.string(),
        locality: z.string(),
        chainageKm: z.number().int(),
      })
      .parse(request.body);
    return reply.status(201).send({ tower: await app.towers.createTower(principal, body) });
  });

  instance.get(ROUTE_LABELS.towers, async (request) => {
    const principal = await requirePrincipal(app, request);
    return { towers: await app.towers.listTowers(principal) };
  });

  instance.get(`${ROUTE_LABELS.towers}/:id`, async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { tower: await app.towers.getTower(principal, id) };
  });

  instance.post(towerArmsPath(':id'), async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    const body = armBody.parse(request.body);
    return { arm: await app.arms.setArms(principal, id, body) };
  });

  instance.get(towerArmsPath(':id'), async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { arm: await app.towers.getArm(principal, id) };
  });

  instance.post(ROUTE_LABELS.signals, async (request, reply) => {
    const principal = await requirePrincipal(app, request);
    const body = z
      .object({
        towerId: z.string(),
        upper: z.number().int(),
        lower: z.number().int(),
      })
      .parse(request.body);
    const signal = await app.signals.record(principal, {
      towerId: body.towerId,
      upperPos: body.upper,
      lowerPos: body.lower,
    });
    return reply.status(201).send({ signal });
  });

  instance.post(ROUTE_LABELS.hops, async (request, reply) => {
    const principal = await requirePrincipal(app, request);
    const body = z
      .object({
        fromTowerId: z.string(),
        toTowerId: z.string(),
        distanceKm: z.number().int(),
      })
      .parse(request.body);
    return reply.status(201).send({ hop: await app.hops.create(principal, body) });
  });

  instance.get(ROUTE_LABELS.hops, async (request) => {
    const principal = await requirePrincipal(app, request);
    return { hops: await app.hops.list(principal) };
  });

  instance.post(ROUTE_LABELS.messages, async (request, reply) => {
    const principal = await requirePrincipal(app, request);
    const body = z
      .object({
        originId: z.string(),
        destId: z.string(),
        glyphs: z.array(z.number().int()),
      })
      .parse(request.body);
    return reply.status(201).send({ message: await app.messages.create(principal, body) });
  });

  instance.get(`${ROUTE_LABELS.messages}/:id`, async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { message: await app.messages.get(principal, id) };
  });

  instance.post(messageActionPath(':id', 'dispatch'), async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { message: await app.messages.dispatch(principal, id) };
  });

  instance.post(messageActionPath(':id', 'relay'), async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { message: await app.messages.relay(principal, id) };
  });

  instance.post(messageActionPath(':id', 'deliver'), async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { message: await app.messages.deliver(principal, id) };
  });

  instance.post(messageActionPath(':id', 'cancel'), async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { message: await app.messages.cancel(principal, id) };
  });

  instance.post(towerFogPath(':id'), async (request, reply) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    const body = z.object({ reason: z.string() }).parse(request.body);
    return reply.status(201).send({ fogHold: await app.fog.open(principal, id, body.reason) });
  });

  instance.post(`${ROUTE_LABELS.fogHolds}/:id${ROUTE_LABELS.clear}`, async (request) => {
    const principal = await requirePrincipal(app, request);
    const { id } = request.params as { id: string };
    return { fogHold: await app.fog.clear(principal, id) };
  });

  instance.get(ROUTE_LABELS.audit, async (request) => {
    const principal = await requirePrincipal(app, request);
    return { entries: await app.audit.list(principal) };
  });
}
