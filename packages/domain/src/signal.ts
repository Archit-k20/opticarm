import {
  createSignalId,
  type Instant,
  type SignalId,
  type TenantId,
  type TowerId,
} from '@opticarm/core';
import { encodeGlyph } from './glyph.js';

export type Signal = {
  readonly id: SignalId;
  readonly tenantId: TenantId;
  readonly towerId: TowerId;
  readonly upperPos: number;
  readonly lowerPos: number;
  readonly code: number;
  readonly createdAt: Instant;
};

export type SignalDraft = {
  readonly upperPos: number;
  readonly lowerPos: number;
};

export function createSignal(input: {
  readonly id?: SignalId;
  readonly tenantId: TenantId;
  readonly towerId: TowerId;
  readonly draft: SignalDraft;
  readonly now: Instant;
}): Signal {
  const code = encodeGlyph(input.draft.upperPos, input.draft.lowerPos);
  return {
    id: input.id ?? createSignalId(),
    tenantId: input.tenantId,
    towerId: input.towerId,
    upperPos: input.draft.upperPos,
    lowerPos: input.draft.lowerPos,
    code,
    createdAt: input.now,
  };
}
