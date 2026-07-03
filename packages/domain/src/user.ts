import {
  createUserId,
  requireEmail,
  requireEnum,
  requireString,
  type Instant,
  type TenantId,
  type UserId,
} from '@opticarm/core';
import { USER_ROLES, type UserRole } from './types.js';

export const parseUserRole = (raw: unknown): UserRole => requireEnum(raw, 'role', USER_ROLES);

export type User = {
  readonly id: UserId;
  readonly tenantId: TenantId;
  readonly email: string;
  readonly displayName: string;
  readonly role: UserRole;
  readonly active: boolean;
  readonly createdAt: Instant;
};

export type UserDraft = {
  readonly email: string;
  readonly displayName: string;
  readonly role: UserRole;
};

export function createUser(input: {
  readonly id?: UserId;
  readonly tenantId: TenantId;
  readonly draft: UserDraft;
  readonly now: Instant;
}): User {
  return {
    id: input.id ?? createUserId(),
    tenantId: input.tenantId,
    email: requireEmail(input.draft.email, 'email'),
    displayName: requireString(input.draft.displayName, 'displayName', 120),
    role: input.draft.role,
    active: true,
    createdAt: input.now,
  };
}
