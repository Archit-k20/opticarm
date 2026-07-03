/**
 * API key issue and verification helpers.
 */

import {
  createCredentialId,
  requireString,
  type CredentialId,
  type Instant,
  type TenantId,
  type UserId,
} from '@opticarm/core';
import type { Credential } from '@opticarm/domain';
import {
  formatApiKey,
  generateApiKey,
  parseApiKey,
  verifySecret,
  hashSecret,
} from '@opticarm/security';

export type IssuedCredential = {
  readonly credential: Credential;
  readonly plaintext: string;
};

export function issueCredential(input: {
  readonly id?: CredentialId;
  readonly tenantId: TenantId;
  readonly userId: UserId;
  readonly label: string;
  readonly plaintext?: string;
  readonly iterations: number;
  readonly now: Instant;
}): IssuedCredential {
  let prefix: string;
  let secret: string;
  let plaintext: string;
  if (input.plaintext === undefined) {
    const generated = generateApiKey();
    prefix = generated.prefix;
    secret = generated.secret;
    plaintext = generated.key;
  } else {
    const parsed = parseApiKey(input.plaintext);
    prefix = parsed.prefix;
    secret = parsed.secret;
    plaintext = formatApiKey(parsed.prefix, parsed.secret);
  }
  const id = input.id ?? createCredentialId();
  return {
    plaintext,
    credential: {
      id,
      tenantId: input.tenantId,
      userId: input.userId,
      keyPrefix: prefix,
      secretHash: hashSecret(secret, input.iterations),
      label: requireString(input.label, 'label', 64),
      revoked: false,
      createdAt: input.now,
    },
  };
}

export function credentialMatches(credential: Credential, plaintext: string): boolean {
  if (credential.revoked) {
    return false;
  }
  const parsed = parseApiKey(plaintext);
  if (parsed.prefix !== credential.keyPrefix) {
    return false;
  }
  return verifySecret(parsed.secret, credential.secretHash);
}
