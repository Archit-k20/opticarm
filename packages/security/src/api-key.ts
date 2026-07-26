/**
 * API key format: `oa_<prefix>_<secret>`.
 */

import { randomBytes } from 'node:crypto';
import { ValidationError } from '@opticarm/core';

export const API_KEY_NAMESPACE = 'oa';
export const API_KEY_PREFIX_LENGTH = 10;
export const API_KEY_SECRET_LENGTH = 32;

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const TOKEN_RE = /^[0-9A-HJKMNP-TV-Z]+$/;

export type ParsedApiKey = {
  readonly namespace: string;
  readonly prefix: string;
  readonly secret: string;
};

function randomToken(length: number): string {
  const bytes = randomBytes(length);
  let token = '';
  for (let i = 0; i < length; i += 1) {
    const byte = bytes[i] ?? 0;
    token += ALPHABET[byte % ALPHABET.length];
  }
  return token;
}

export function generateKeyPrefix(): string {
  return randomToken(API_KEY_PREFIX_LENGTH);
}

export function generateKeySecret(): string {
  return randomToken(API_KEY_SECRET_LENGTH);
}

export function formatApiKey(prefix: string, secret: string): string {
  return `${API_KEY_NAMESPACE}_${prefix}_${secret}`;
}

export type GeneratedApiKey = {
  readonly key: string;
  readonly prefix: string;
  readonly secret: string;
};

export function generateApiKey(): GeneratedApiKey {
  const prefix = generateKeyPrefix();
  const secret = generateKeySecret();
  return { key: formatApiKey(prefix, secret), prefix, secret };
}

export function parseApiKey(raw: unknown): ParsedApiKey {
  if (typeof raw !== 'string') {
    throw new ValidationError('API key must be a string', { details: { reason: 'not_a_string' } });
  }
  const parts = raw.trim().split('_');
  if (parts.length !== 3) {
    throw new ValidationError('API key must have the form oa_<prefix>_<secret>', {
      details: { reason: 'bad_shape', segments: parts.length },
    });
  }
  const [namespace, prefix, secret] = parts as [string, string, string];
  if (namespace !== API_KEY_NAMESPACE) {
    throw new ValidationError(`API key namespace must be "${API_KEY_NAMESPACE}"`, {
      details: { reason: 'bad_namespace' },
    });
  }
  if (prefix.length !== API_KEY_PREFIX_LENGTH || !TOKEN_RE.test(prefix)) {
    throw new ValidationError('API key prefix is malformed', { details: { reason: 'bad_prefix' } });
  }
  if (secret.length !== API_KEY_SECRET_LENGTH || !TOKEN_RE.test(secret)) {
    throw new ValidationError('API key secret is malformed', { details: { reason: 'bad_secret' } });
  }
  return { namespace, prefix, secret };
}

export function extractBearerToken(header: string | undefined): string | undefined {
  if (header === undefined) {
    return undefined;
  }
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1];
}

export const PINO_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers["x-api-key"]',
  'body.secret',
  'body.apiKey',
] as const;
