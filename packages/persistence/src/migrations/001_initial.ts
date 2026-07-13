import { STORAGE_LABELS as T } from '@opticarm/domain';

export const MIGRATION_NAME = '001_initial';

export const STATEMENTS: readonly string[] = [
  `CREATE TABLE ${T.tenants} (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    locality TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE ${T.users} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    email TEXT NOT NULL,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL,
    active INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX oa_users_tenant_email ON ${T.users} (tenant_id, email)`,
  `CREATE TABLE ${T.credentials} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    key_prefix TEXT NOT NULL,
    secret_hash TEXT NOT NULL,
    label TEXT NOT NULL,
    revoked INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX oa_credentials_prefix ON ${T.credentials} (key_prefix)`,
  `CREATE TABLE ${T.towers} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    locality TEXT NOT NULL,
    chainage_km INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX oa_towers_tenant_code ON ${T.towers} (tenant_id, code)`,
  `CREATE UNIQUE INDEX oa_towers_tenant_chainage ON ${T.towers} (tenant_id, chainage_km)`,
  `CREATE TABLE ${T.arms} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    tower_id TEXT NOT NULL,
    upper_pos INTEGER NOT NULL,
    lower_pos INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX oa_arms_tower ON ${T.arms} (tenant_id, tower_id)`,
  `CREATE TABLE ${T.signals} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    tower_id TEXT NOT NULL,
    upper_pos INTEGER NOT NULL,
    lower_pos INTEGER NOT NULL,
    code INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX oa_signals_tower ON ${T.signals} (tenant_id, tower_id)`,
  `CREATE TABLE ${T.hops} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    from_tower_id TEXT NOT NULL,
    to_tower_id TEXT NOT NULL,
    distance_km INTEGER NOT NULL,
    delay_min INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX oa_hops_pair ON ${T.hops} (tenant_id, from_tower_id, to_tower_id)`,
  `CREATE TABLE ${T.messages} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    origin_id TEXT NOT NULL,
    dest_id TEXT NOT NULL,
    glyphs_json TEXT NOT NULL,
    checksum INTEGER NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX oa_messages_origin ON ${T.messages} (tenant_id, origin_id)`,
  `CREATE TABLE ${T.fogHolds} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    tower_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL,
    opened_at TEXT NOT NULL,
    cleared_at TEXT
  )`,
  `CREATE INDEX oa_fog_open_tower ON ${T.fogHolds} (tenant_id, tower_id, status)`,
  `CREATE TABLE ${T.audit} (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    action TEXT NOT NULL,
    subject_type TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    summary TEXT NOT NULL,
    metadata_json TEXT NOT NULL
  )`,
];
