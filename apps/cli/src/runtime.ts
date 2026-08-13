/**
 * Shared CLI runtime: load config, optionally override database path.
 */

import { NotFoundError } from '@opticarm/core';
import {
  createApp,
  loadConfig,
  type CreateAppOptions,
  type OpticarmApp,
} from '@opticarm/application';
import type { Principal } from '@opticarm/identity';

export type CliOverrides = CreateAppOptions & {
  databaseFile?: string;
};

export function openCliApp(overrides: CliOverrides): OpticarmApp {
  const base = overrides.config ?? loadConfig();
  const config =
    overrides.databaseFile === undefined
      ? base
      : {
          ...base,
          database: { ...base.database, file: overrides.databaseFile },
        };
  return createApp({ ...overrides, config });
}

export async function principalFor(
  app: OpticarmApp,
  tenantCode: string,
  apiKey: string,
): Promise<Principal> {
  const tenant = await app.uow.repositories.findTenantByCode(tenantCode.toUpperCase());
  if (tenant === undefined) {
    throw new NotFoundError('Tenant not found');
  }
  return app.auth.authenticate(apiKey, tenant.id);
}
