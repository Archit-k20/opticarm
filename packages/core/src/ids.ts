/** Prefixed branded identifiers for Opticarm entities. */

import { tag, type Nominal } from './nominal.js';
import { randomIdProvider, type IdProvider } from './id-source.js';
import { ValidationError } from './errors.js';

const BODY_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,127}$/;

export type TenantId = Nominal<string, 'TenantId'>;
export type UserId = Nominal<string, 'UserId'>;
export type TowerId = Nominal<string, 'TowerId'>;
export type ArmId = Nominal<string, 'ArmId'>;
export type SignalId = Nominal<string, 'SignalId'>;
export type HopId = Nominal<string, 'HopId'>;
export type MessageId = Nominal<string, 'MessageId'>;
export type FogHoldId = Nominal<string, 'FogHoldId'>;
export type AuditId = Nominal<string, 'AuditId'>;
export type CredentialId = Nominal<string, 'CredentialId'>;
export type RequestId = Nominal<string, 'RequestId'>;

export type IdKind =
  | 'TenantId'
  | 'UserId'
  | 'TowerId'
  | 'ArmId'
  | 'SignalId'
  | 'HopId'
  | 'MessageId'
  | 'FogHoldId'
  | 'AuditId'
  | 'CredentialId'
  | 'RequestId';

export const ID_PREFIXES: Readonly<Record<IdKind, string>> = Object.freeze({
  TenantId: 'ten',
  UserId: 'usr',
  TowerId: 'tow',
  ArmId: 'arm',
  SignalId: 'sig',
  HopId: 'hop',
  MessageId: 'msg',
  FogHoldId: 'fog',
  AuditId: 'aud',
  CredentialId: 'cred',
  RequestId: 'req',
});

function validate(raw: unknown, kind: IdKind): string {
  if (typeof raw !== 'string') {
    throw new ValidationError(`${kind} must be a string`, {
      details: { kind, reason: 'not_a_string' },
    });
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(`${kind} must be a non-empty string`, {
      details: { kind, reason: 'empty' },
    });
  }
  const prefix = ID_PREFIXES[kind];
  if (!trimmed.startsWith(`${prefix}_`)) {
    throw new ValidationError(`${kind} must start with "${prefix}_"`, {
      details: { kind, value: trimmed, reason: 'bad_prefix', expectedPrefix: prefix },
    });
  }
  const body = trimmed.slice(prefix.length + 1);
  if (!BODY_RE.test(body)) {
    throw new ValidationError(`${kind} has an invalid body`, {
      details: { kind, value: trimmed, reason: 'bad_body' },
    });
  }
  return trimmed;
}

type IdHelpers<K extends IdKind> = {
  readonly create: (provider?: IdProvider) => Nominal<string, K>;
  readonly parse: (raw: unknown) => Nominal<string, K>;
  readonly tryParse: (raw: unknown) => Nominal<string, K> | undefined;
};

function defineId<K extends IdKind>(kind: K): IdHelpers<K> {
  const prefix = ID_PREFIXES[kind];
  const parse = (raw: unknown): Nominal<string, K> => tag(validate(raw, kind), kind);
  const tryParse = (raw: unknown): Nominal<string, K> | undefined => {
    try {
      return parse(raw);
    } catch {
      return undefined;
    }
  };
  return {
    create: (provider: IdProvider = randomIdProvider): Nominal<string, K> =>
      tag(`${prefix}_${provider.next()}`, kind),
    parse,
    tryParse,
  };
}

const tenant = defineId('TenantId');
const user = defineId('UserId');
const tower = defineId('TowerId');
const arm = defineId('ArmId');
const signal = defineId('SignalId');
const hop = defineId('HopId');
const message = defineId('MessageId');
const fogHold = defineId('FogHoldId');
const audit = defineId('AuditId');
const credential = defineId('CredentialId');
const request = defineId('RequestId');

export const createTenantId = tenant.create;
export const parseTenantId = tenant.parse;
export const tryParseTenantId = tenant.tryParse;
export const createUserId = user.create;
export const parseUserId = user.parse;
export const tryParseUserId = user.tryParse;
export const createTowerId = tower.create;
export const parseTowerId = tower.parse;
export const tryParseTowerId = tower.tryParse;
export const createArmId = arm.create;
export const parseArmId = arm.parse;
export const tryParseArmId = arm.tryParse;
export const createSignalId = signal.create;
export const parseSignalId = signal.parse;
export const tryParseSignalId = signal.tryParse;
export const createHopId = hop.create;
export const parseHopId = hop.parse;
export const tryParseHopId = hop.tryParse;
export const createMessageId = message.create;
export const parseMessageId = message.parse;
export const tryParseMessageId = message.tryParse;
export const createFogHoldId = fogHold.create;
export const parseFogHoldId = fogHold.parse;
export const tryParseFogHoldId = fogHold.tryParse;
export const createAuditId = audit.create;
export const parseAuditId = audit.parse;
export const tryParseAuditId = audit.tryParse;
export const createCredentialId = credential.create;
export const parseCredentialId = credential.parse;
export const tryParseCredentialId = credential.tryParse;
export const createRequestId = request.create;
export const parseRequestId = request.parse;
export const tryParseRequestId = request.tryParse;
