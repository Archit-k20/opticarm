/**
 * Fastify server assembly.
 */

import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { PINO_REDACT_PATHS } from '@opticarm/security';
import type { OpticarmApp } from '@opticarm/application';
import { attachRequestId } from './context.js';
import { toErrorResponse } from './errors.js';
import { registerAppRoutes, registerHealthRoutes } from './routes/routes.js';

export const API_PREFIX = '/api/v1';

export type BuildServerOptions = {
  readonly logLevel?: string;
};

export async function buildServer(
  app: OpticarmApp,
  options: BuildServerOptions = {},
): Promise<FastifyInstance> {
  const level = options.logLevel ?? app.config.logLevel;
  const instance = Fastify({
    bodyLimit: app.config.server.requestBodyLimitBytes,
    disableRequestLogging: level === 'silent',
    logger:
      level === 'silent'
        ? false
        : {
            level,
            redact: { paths: [...PINO_REDACT_PATHS], censor: '***' },
          },
  });

  await instance.register(cors, {
    origin: app.config.server.corsOrigins.length === 0 ? false : [...app.config.server.corsOrigins],
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['authorization', 'content-type', 'x-tenant-id'],
  });

  attachRequestId(app, instance);

  instance.setErrorHandler((error, request, reply) => {
    const mapped = toErrorResponse(error, request.opticarmRequestId);
    if (mapped.status >= 500) {
      request.log.error({ err: error }, 'unhandled request failure');
    }
    return reply.status(mapped.status).send(mapped.body);
  });

  instance.setNotFoundHandler((request, reply) =>
    reply.status(404).send({
      error: {
        code: 'not_found',
        message: `No route for ${request.method} ${request.url}`,
        details: {},
        requestId: request.opticarmRequestId,
      },
    }),
  );

  registerHealthRoutes(app, instance);

  await instance.register(
    async (scope) => {
      registerHealthRoutes(app, scope);
      registerAppRoutes(app, scope);
    },
    { prefix: API_PREFIX },
  );

  return instance;
}

export async function startServer(app: OpticarmApp): Promise<{
  readonly instance: FastifyInstance;
  readonly address: string;
}> {
  const instance = await buildServer(app);
  const address = await instance.listen({
    host: app.config.server.host,
    port: app.config.server.port,
  });
  return { instance, address };
}
