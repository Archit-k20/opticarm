/**
 * Authenticated principal.
 */

import { ForbiddenError, type CredentialId, type TenantId, type UserId } from '@opticarm/core';
import type { User, UserRole } from '@opticarm/domain';
import { permissionsForRole, roleHasPermission, type Permission } from '@opticarm/security';

export type Principal = {
  readonly tenantId: TenantId;
  readonly userId: UserId;
  readonly credentialId: CredentialId;
  readonly role: UserRole;
  readonly permissions: readonly Permission[];
};

export function createPrincipal(user: User, credentialId: CredentialId): Principal {
  return {
    tenantId: user.tenantId,
    userId: user.id,
    credentialId,
    role: user.role,
    permissions: permissionsForRole(user.role),
  };
}

export function principalHas(principal: Principal, permission: Permission): boolean {
  return roleHasPermission(principal.role, permission);
}

export function requirePermission(principal: Principal, permission: Permission): void {
  if (!principalHas(principal, permission)) {
    throw new ForbiddenError(`Permission "${permission}" is required`, {
      details: { role: principal.role, permission },
    });
  }
}

export function requireTenantScope(principal: Principal, tenantId: TenantId): void {
  if (principal.tenantId !== tenantId) {
    throw new ForbiddenError('Credential is not scoped to the requested tenant', {
      details: { expected: principal.tenantId, requested: tenantId },
    });
  }
}

export function createSystemPrincipal(
  tenantId: TenantId,
  userId: UserId,
  credentialId: CredentialId,
): Principal {
  return {
    tenantId,
    userId,
    credentialId,
    role: 'admin',
    permissions: permissionsForRole('admin'),
  };
}
