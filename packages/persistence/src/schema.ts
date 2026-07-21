import { STORAGE_LABELS } from '@opticarm/domain';

export interface Database {
  oa_migrations: { name: string; applied_at: string };
  oa_tenants: { id: string; code: string; name: string; locality: string; created_at: string };
  oa_users: {
    id: string;
    tenant_id: string;
    email: string;
    display_name: string;
    role: string;
    active: number;
    created_at: string;
  };
  oa_credentials: {
    id: string;
    tenant_id: string;
    user_id: string;
    key_prefix: string;
    secret_hash: string;
    label: string;
    revoked: number;
    created_at: string;
  };
  oa_towers: {
    id: string;
    tenant_id: string;
    code: string;
    name: string;
    locality: string;
    chainage_km: number;
    created_at: string;
  };
  oa_arms: {
    id: string;
    tenant_id: string;
    tower_id: string;
    upper_pos: number;
    lower_pos: number;
    created_at: string;
    updated_at: string;
  };
  oa_signals: {
    id: string;
    tenant_id: string;
    tower_id: string;
    upper_pos: number;
    lower_pos: number;
    code: number;
    created_at: string;
  };
  oa_hops: {
    id: string;
    tenant_id: string;
    from_tower_id: string;
    to_tower_id: string;
    distance_km: number;
    delay_min: number;
    created_at: string;
  };
  oa_messages: {
    id: string;
    tenant_id: string;
    origin_id: string;
    dest_id: string;
    glyphs_json: string;
    checksum: number;
    status: string;
    created_at: string;
    updated_at: string;
  };
  oa_fog_holds: {
    id: string;
    tenant_id: string;
    tower_id: string;
    reason: string;
    status: string;
    opened_at: string;
    cleared_at: string | null;
  };
  oa_audit: {
    id: string;
    tenant_id: string;
    occurred_at: string;
    actor_id: string;
    action: string;
    subject_type: string;
    subject_id: string;
    summary: string;
    metadata_json: string;
  };
}

export const TABLE_NAMES = STORAGE_LABELS;
