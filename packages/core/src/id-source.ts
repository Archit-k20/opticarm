/**
 * Identifier tokens.
 *
 * Production uses random UUID bodies. Tests inject a sequential provider so CSV
 * snapshots and audit trails stay byte-stable.
 */

import { randomUUID } from 'node:crypto';

export type IdProvider = {
  next(): string;
};

export const randomIdProvider: IdProvider = {
  next(): string {
    return randomUUID();
  },
};

export function createSequentialIds(seed: string): IdProvider {
  let n = 0;
  return {
    next(): string {
      n += 1;
      return `${seed}-${String(n).padStart(6, '0')}`;
    },
  };
}
