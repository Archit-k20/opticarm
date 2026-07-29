/** Role to permission map for Opticarm. */

import { ForbiddenError } from '@opticarm/core';
import { roleLabel, type UserRole } from '@opticarm/domain';

export type Permission =
  | 'tenant:read'
  | 'tenant:write'
  | 'user:read'
  | 'user:write'
  | 'tower:read'
  | 'tower:write'
  | 'arm:read'
  | 'arm:write'
  | 'signal:read'
  | 'signal:write'
  | 'hop:read'
  | 'hop:write'
  | 'message:read'
  | 'message:write'
  | 'fog:read'
  | 'fog:write'
  | 'audit:read';

export const ALL_PERMISSIONS: readonly Permission[] = Object.freeze([
  'arm:read',
  'arm:write',
  'audit:read',
  'fog:read',
  'fog:write',
  'hop:read',
  'hop:write',
  'message:read',
  'message:write',
  'signal:read',
  'signal:write',
  'tenant:read',
  'tenant:write',
  'tower:read',
  'tower:write',
  'user:read',
  'user:write',
]);

const READ_ONLY: readonly Permission[] = Object.freeze([
  'arm:read',
  'audit:read',
  'fog:read',
  'hop:read',
  'message:read',
  'signal:read',
  'tenant:read',
  'tower:read',
  'user:read',
]);

export const ROLE_PERMISSIONS: Readonly<Record<UserRole, readonly Permission[]>> = Object.freeze({
  admin: ALL_PERMISSIONS,
  director: Object.freeze([
    ...READ_ONLY,
    'fog:write',
    'hop:write',
    'message:write',
    'tower:write',
  ] as readonly Permission[]),
  stationnaire: Object.freeze([...READ_ONLY, 'arm:write', 'signal:write'] as readonly Permission[]),
  inspector: Object.freeze([...READ_ONLY, 'fog:write'] as readonly Permission[]),
  readonly: READ_ONLY,
});

export function permissionsForRole(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function roleHasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function assertPermission(role: UserRole, permission: Permission): void {
  if (!roleHasPermission(role, permission)) {
    throw new ForbiddenError(`${roleLabel(role)} lacks permission "${permission}"`, {
      details: { role, permission },
    });
  }
}
