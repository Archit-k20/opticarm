export type UserRole = 'admin' | 'director' | 'stationnaire' | 'inspector' | 'readonly';

export type MessageStatus = 'drafted' | 'dispatched' | 'relayed' | 'delivered' | 'cancelled';

export type FogHoldStatus = 'open' | 'cleared';

export const USER_ROLES: readonly UserRole[] = Object.freeze([
  'admin',
  'director',
  'stationnaire',
  'inspector',
  'readonly',
]);

export const MESSAGE_STATUSES: readonly MessageStatus[] = Object.freeze([
  'drafted',
  'dispatched',
  'relayed',
  'delivered',
  'cancelled',
]);

export const FOG_HOLD_STATUSES: readonly FogHoldStatus[] = Object.freeze(['open', 'cleared']);

export const ARM_POSITION_MIN = 0;
export const ARM_POSITION_MAX = 7;
export const GLYPH_CODE_MIN = 0;
export const GLYPH_CODE_MAX = 63;
export const CHAINAGE_KM_MIN = 0;
export const CHAINAGE_KM_MAX = 5000;
export const DISTANCE_KM_MIN = 1;
export const DISTANCE_KM_MAX = 500;
export const CHECKSUM_MODULUS = 64;
