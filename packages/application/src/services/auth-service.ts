/** Tenant bootstrap and API-key authentication. */

import { parseApiKey } from '@opticarm/security';
import {
  ConflictError,
  UnauthorizedError,
  createCredentialId,
  createTenantId,
  createUserId,
} from '@opticarm/core';
import {
  AUDIT_SUBJECTS,
  createTenant,
  createUser,
  parseUserRole,
  roleLabel,
} from '@opticarm/domain';
import {
  createPrincipal,
  credentialMatches,
  issueCredential,
  requirePermission,
  type Principal,
} from '@opticarm/identity';
import { recordAudit, type AppContext } from '../context.js';

export type BootstrapResult = {
  readonly tenantCode: string;
  readonly tenantId: string;
  readonly adminEmail: string;
  readonly apiKey: string;
  readonly credentialId: string;
};

export type CreateUserResult = {
  readonly userId: string;
  readonly email: string;
  readonly role: string;
  readonly apiKey: string;
  readonly credentialId: string;
};

export type AuthService = {
  bootstrap(input: {
    readonly code: string;
    readonly name: string;
    readonly locality: string;
    readonly adminEmail: string;
    readonly adminName: string;
  }): Promise<BootstrapResult>;
  createUser(
    principal: Principal,
    input: { readonly email: string; readonly displayName: string; readonly role: string },
  ): Promise<CreateUserResult>;
  listUsers(principal: Principal): Promise<
    readonly {
      readonly id: string;
      readonly email: string;
      readonly displayName: string;
      readonly role: string;
      readonly roleLabel: string;
      readonly active: boolean;
    }[]
  >;
  authenticate(apiKey: string, tenantId: string): Promise<Principal>;
};

export function createAuthService(ctx: AppContext): AuthService {
  return {
    async bootstrap(input) {
      return ctx.uow.withTransaction(async (repos) => {
        const existing = await repos.findTenantByCode(input.code.toUpperCase());
        if (existing !== undefined) {
          throw new ConflictError('Tenant code is already in use', {
            details: { code: input.code },
          });
        }
        const now = ctx.clock.now();
        const tenant = createTenant({
          id: createTenantId(ctx.ids),
          draft: { code: input.code, name: input.name, locality: input.locality },
          now,
        });
        const admin = createUser({
          id: createUserId(ctx.ids),
          tenantId: tenant.id,
          draft: { email: input.adminEmail, displayName: input.adminName, role: 'admin' },
          now,
        });
        const issued = issueCredential({
          id: createCredentialId(ctx.ids),
          tenantId: tenant.id,
          userId: admin.id,
          label: 'bootstrap',
          iterations: ctx.config.security.hashIterations,
          now,
        });
        await repos.insertTenant(tenant);
        await repos.insertUser(admin);
        await repos.insertCredential(issued.credential);
        const principal = createPrincipal(admin, issued.credential.id);
        await recordAudit(ctx, repos, principal, {
          action: 'tenant.created',
          subjectType: AUDIT_SUBJECTS.tenant,
          subjectId: tenant.id,
          summary: `Bootstrapped tenant ${tenant.code}`,
        });
        return {
          tenantCode: tenant.code,
          tenantId: tenant.id,
          adminEmail: admin.email,
          apiKey: issued.plaintext,
          credentialId: issued.credential.id,
        };
      });
    },
    async createUser(principal, input) {
      requirePermission(principal, 'user:write');
      return ctx.uow.withTransaction(async (repos) => {
        const email = input.email.toLowerCase();
        if ((await repos.findUserByEmail(principal.tenantId, email)) !== undefined) {
          throw new ConflictError('User email is already in use');
        }
        const now = ctx.clock.now();
        const role = parseUserRole(input.role);
        const user = createUser({
          id: createUserId(ctx.ids),
          tenantId: principal.tenantId,
          draft: { email, displayName: input.displayName, role },
          now,
        });
        const issued = issueCredential({
          id: createCredentialId(ctx.ids),
          tenantId: principal.tenantId,
          userId: user.id,
          label: 'issued',
          iterations: ctx.config.security.hashIterations,
          now,
        });
        await repos.insertUser(user);
        await repos.insertCredential(issued.credential);
        await recordAudit(ctx, repos, principal, {
          action: 'user.created',
          subjectType: AUDIT_SUBJECTS.user,
          subjectId: user.id,
          summary: `Created ${roleLabel(user.role)} ${user.email}`,
        });
        await recordAudit(ctx, repos, principal, {
          action: 'credential.issued',
          subjectType: AUDIT_SUBJECTS.credential,
          subjectId: issued.credential.id,
          summary: `Issued credential for ${user.email}`,
        });
        return {
          userId: user.id,
          email: user.email,
          role: user.role,
          apiKey: issued.plaintext,
          credentialId: issued.credential.id,
        };
      });
    },
    async listUsers(principal) {
      requirePermission(principal, 'user:read');
      const users = await ctx.uow.repositories.listUsers(principal.tenantId);
      return users.map((user) => ({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        roleLabel: roleLabel(user.role),
        active: user.active,
      }));
    },
    async authenticate(apiKey, tenantId) {
      let parsed: ReturnType<typeof parseApiKey>;
      try {
        parsed = parseApiKey(apiKey);
      } catch {
        throw new UnauthorizedError('API key was not recognised');
      }
      const credential = await ctx.uow.repositories.findCredentialByPrefix(parsed.prefix);
      if (credential === undefined || !credentialMatches(credential, apiKey)) {
        throw new UnauthorizedError('API key was not recognised');
      }
      if (credential.tenantId !== tenantId) {
        throw new UnauthorizedError('Tenant mismatch');
      }
      const user = await ctx.uow.repositories.findUserById(credential.tenantId, credential.userId);
      if (user === undefined || !user.active) {
        throw new UnauthorizedError('Credential is not bound to an active user');
      }
      return createPrincipal(user, credential.id);
    },
  };
}
