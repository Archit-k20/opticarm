/**
 * Cursor pagination helpers for list endpoints.
 */

import { requireInt } from './validation.js';

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 200;

export type PageRequest = {
  readonly limit: number;
  readonly cursor?: string;
};

export type Page<T> = {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
};

export function normalizePageRequest(input: {
  readonly limit?: number;
  readonly cursor?: string;
}): PageRequest {
  const limit =
    input.limit === undefined
      ? DEFAULT_PAGE_SIZE
      : requireInt(input.limit, 'limit', 1, MAX_PAGE_SIZE);
  if (input.cursor === undefined || input.cursor.trim() === '') {
    return { limit };
  }
  return { limit, cursor: input.cursor.trim() };
}

export function slicePage<T>(
  items: readonly T[],
  limit: number,
): { readonly items: readonly T[]; readonly hasMore: boolean } {
  if (items.length <= limit) {
    return { items, hasMore: false };
  }
  return { items: items.slice(0, limit), hasMore: true };
}
