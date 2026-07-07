import {
  parseArmId,
  parseAuditId,
  parseCredentialId,
  parseFogHoldId,
  parseHopId,
  parseInstant,
  parseMessageId,
  parseSignalId,
  parseTenantId,
  parseTowerId,
  parseUserId,
  type AuditEntry,
} from '@opticarm/core';
import type {
  Arm,
  Credential,
  FogHold,
  FogHoldStatus,
  Hop,
  Message,
  MessageStatus,
  Signal,
  Tenant,
  Tower,
  User,
  UserRole,
} from '@opticarm/domain';
import type { Database } from './schema.js';

type TenantRow = Database['oa_tenants'];
type UserRow = Database['oa_users'];
type CredentialRow = Database['oa_credentials'];
type TowerRow = Database['oa_towers'];
type ArmRow = Database['oa_arms'];
type SignalRow = Database['oa_signals'];
type HopRow = Database['oa_hops'];
type MessageRow = Database['oa_messages'];
type FogRow = Database['oa_fog_holds'];
type AuditRow = Database['oa_audit'];

export function mapTenant(row: TenantRow): Tenant {
  return {
    id: parseTenantId(row.id),
    code: row.code,
    name: row.name,
    locality: row.locality,
    createdAt: parseInstant(row.created_at),
  };
}

export function mapUser(row: UserRow): User {
  return {
    id: parseUserId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    email: row.email,
    displayName: row.display_name,
    role: row.role as UserRole,
    active: row.active === 1,
    createdAt: parseInstant(row.created_at),
  };
}

export function mapCredential(row: CredentialRow): Credential {
  return {
    id: parseCredentialId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    userId: parseUserId(row.user_id),
    keyPrefix: row.key_prefix,
    secretHash: row.secret_hash,
    label: row.label,
    revoked: row.revoked === 1,
    createdAt: parseInstant(row.created_at),
  };
}

export function mapTower(row: TowerRow): Tower {
  return {
    id: parseTowerId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    code: row.code,
    name: row.name,
    locality: row.locality,
    chainageKm: row.chainage_km,
    createdAt: parseInstant(row.created_at),
  };
}

export function mapArm(row: ArmRow): Arm {
  return {
    id: parseArmId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    towerId: parseTowerId(row.tower_id),
    upperPos: row.upper_pos,
    lowerPos: row.lower_pos,
    createdAt: parseInstant(row.created_at),
    updatedAt: parseInstant(row.updated_at),
  };
}

export function mapSignal(row: SignalRow): Signal {
  return {
    id: parseSignalId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    towerId: parseTowerId(row.tower_id),
    upperPos: row.upper_pos,
    lowerPos: row.lower_pos,
    code: row.code,
    createdAt: parseInstant(row.created_at),
  };
}

export function mapHop(row: HopRow): Hop {
  return {
    id: parseHopId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    fromTowerId: parseTowerId(row.from_tower_id),
    toTowerId: parseTowerId(row.to_tower_id),
    distanceKm: row.distance_km,
    delayMin: row.delay_min,
    createdAt: parseInstant(row.created_at),
  };
}

export function mapMessage(row: MessageRow): Message {
  return {
    id: parseMessageId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    originId: parseTowerId(row.origin_id),
    destId: parseTowerId(row.dest_id),
    glyphs: JSON.parse(row.glyphs_json) as readonly number[],
    checksum: row.checksum,
    status: row.status as MessageStatus,
    createdAt: parseInstant(row.created_at),
    updatedAt: parseInstant(row.updated_at),
  };
}

export function mapFogHold(row: FogRow): FogHold {
  return {
    id: parseFogHoldId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    towerId: parseTowerId(row.tower_id),
    reason: row.reason,
    status: row.status as FogHoldStatus,
    openedAt: parseInstant(row.opened_at),
    clearedAt: row.cleared_at === null ? null : parseInstant(row.cleared_at),
  };
}

export function mapAudit(row: AuditRow): AuditEntry {
  return {
    id: parseAuditId(row.id),
    tenantId: parseTenantId(row.tenant_id),
    occurredAt: parseInstant(row.occurred_at),
    actorId: parseUserId(row.actor_id),
    action: row.action as AuditEntry['action'],
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    summary: row.summary,
    metadata: JSON.parse(row.metadata_json) as Record<string, unknown>,
  };
}
