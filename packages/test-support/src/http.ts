import { buildServer } from '@opticarm/api';
import type { OpticarmApp } from '@opticarm/application';
import type { FastifyInstance } from 'fastify';

export async function createTestApi(app: OpticarmApp): Promise<FastifyInstance> {
  return buildServer(app, { logLevel: 'silent' });
}
