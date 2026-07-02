import { normalizeCode } from '@opticarm/core';

export function tenantCode(value: string): string {
  return normalizeCode(value);
}
