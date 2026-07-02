import { createTenantId, requireString, type Instant, type TenantId } from '@opticarm/core';
import { tenantCode } from './tenant-code.js';

export type Tenant = {
  readonly id: TenantId;
  readonly code: string;
  readonly name: string;
  readonly locality: string;
  readonly createdAt: Instant;
};

export type TenantDraft = {
  readonly code: string;
  readonly name: string;
  readonly locality: string;
};

export function createTenant(input: {
  readonly id?: TenantId;
  readonly draft: TenantDraft;
  readonly now: Instant;
}): Tenant {
  return {
    id: input.id ?? createTenantId(),
    code: tenantCode(input.draft.code),
    name: requireString(input.draft.name, 'name', 120),
    locality: requireString(input.draft.locality, 'locality', 120),
    createdAt: input.now,
  };
}
