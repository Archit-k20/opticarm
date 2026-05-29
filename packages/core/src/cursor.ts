/**
 * Opaque list cursors encoded as base64url JSON.
 */

import { ValidationError } from './errors.js';

export type CursorPayload = {
  readonly k: string;
  readonly t: string;
  readonly o: string;
};

export function encodeCursorPayload(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursorPayload(raw: string): CursorPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
  } catch (error: unknown) {
    throw new ValidationError('Cursor payload is not valid base64 JSON', { cause: error });
  }
  if (
    parsed === null ||
    typeof parsed !== 'object' ||
    !('k' in parsed) ||
    !('t' in parsed) ||
    !('o' in parsed)
  ) {
    throw new ValidationError('Cursor payload is missing required fields');
  }
  const record = parsed as Record<string, unknown>;
  if (
    typeof record['k'] !== 'string' ||
    typeof record['t'] !== 'string' ||
    typeof record['o'] !== 'string'
  ) {
    throw new ValidationError('Cursor payload fields must be strings');
  }
  return { k: record['k'], t: record['t'], o: record['o'] };
}
