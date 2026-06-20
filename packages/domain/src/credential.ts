import type { CredentialId, Instant, TenantId, UserId } from '@opticarm/core';

export type Credential = {
  readonly id: CredentialId;
  readonly tenantId: TenantId;
  readonly userId: UserId;
  readonly keyPrefix: string;
  readonly secretHash: string;
  readonly label: string;
  readonly revoked: boolean;
  readonly createdAt: Instant;
};
