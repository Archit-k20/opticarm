import type { UserRole } from './types.js';

export const ROLE_LABELS: Readonly<Record<UserRole, string>> = Object.freeze({
  admin: 'Administrator',
  director: 'Line director',
  stationnaire: 'Stationnaire',
  inspector: 'Inspector',
  readonly: 'Read only',
});

export function roleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}
