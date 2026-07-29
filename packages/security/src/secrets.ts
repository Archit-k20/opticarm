/**
 * Secret hashing for API keys.
 *
 * Uses scrypt with a per-secret salt. Iteration count comes from configuration
 * so tests can run a cheap hash without changing the verify path.
 */

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { ValidationError } from '@opticarm/core';

const SALT_BYTES = 16;
const KEY_BYTES = 32;

export function hashSecret(secret: string, iterations: number): string {
  if (secret.length < 12) {
    throw new ValidationError('API secret must be at least 12 characters', {
      details: { length: secret.length },
    });
  }
  const salt = randomBytes(SALT_BYTES);
  const key = scryptSync(secret, salt, KEY_BYTES, { N: iterationsToN(iterations), r: 8, p: 1 });
  return `scrypt$${iterations}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export function verifySecret(secret: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'scrypt') {
    return false;
  }
  const iterations = Number.parseInt(parts[1] ?? '', 10);
  const salt = Buffer.from(parts[2] ?? '', 'base64url');
  const expected = Buffer.from(parts[3] ?? '', 'base64url');
  if (!Number.isInteger(iterations) || salt.length === 0 || expected.length === 0) {
    return false;
  }
  const actual = scryptSync(secret, salt, expected.length, {
    N: iterationsToN(iterations),
    r: 8,
    p: 1,
  });
  if (actual.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(actual, expected);
}

function iterationsToN(iterations: number): number {
  // Map the configured iteration hint onto a legal scrypt N (power of two).
  if (iterations <= 2_000) return 16;
  if (iterations <= 16_000) return 32;
  if (iterations <= 64_000) return 64;
  return 128;
}
