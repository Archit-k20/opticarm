/**
 * Request id and bearer auth.
 */

import type { FastifyInstance, FastifyRequest } from 'fastify';
import { createRequestId, UnauthorizedError } from '@opticarm/core';
import type { OpticarmApp } from '@opticarm/application';
import type { Principal } from '@opticarm/identity';

declare module 'fastify' {
  interface FastifyRequest {
    opticarmRequestId: string;
    principal?: Principal;
  }
}

export function attachRequestId(app: OpticarmApp, instance: FastifyInstance): void {
  instance.addHook('onRequest', async (request) => {
    const header = request.headers['x-request-id'];
    const raw = Array.isArray(header) ? header[0] : header;
    request.opticarmRequestId = raw ?? createRequestId(app.ids);
  });
}

export async function requirePrincipal(
  app: OpticarmApp,
  request: FastifyRequest,
): Promise<Principal> {
  if (request.principal !== undefined) {
    return request.principal;
  }
  const header = request.headers.authorization;
  if (header === undefined || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authorization Bearer token is required');
  }
  const tenantHeader = request.headers['x-tenant-id'];
  const tenantId = Array.isArray(tenantHeader) ? tenantHeader[0] : tenantHeader;
  if (tenantId === undefined || tenantId.trim() === '') {
    throw new UnauthorizedError('X-Tenant-Id header is required');
  }
  const principal = await app.auth.authenticate(header.slice('Bearer '.length), tenantId.trim());
  request.principal = principal;
  return principal;
}
