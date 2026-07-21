import type { Kysely, Transaction } from 'kysely';
import type {
  ArmId,
  AuditEntry,
  FogHoldId,
  HopId,
  MessageId,
  SignalId,
  TenantId,
  TowerId,
  UserId,
} from '@opticarm/core';
import type {
  Arm,
  Credential,
  FogHold,
  Hop,
  Message,
  Signal,
  Tenant,
  Tower,
  User,
} from '@opticarm/domain';
import type { Database } from './schema.js';
import {
  mapArm,
  mapAudit,
  mapCredential,
  mapFogHold,
  mapHop,
  mapMessage,
  mapSignal,
  mapTenant,
  mapTower,
  mapUser,
} from './mappers.js';

export type Db = Kysely<Database> | Transaction<Database>;

export type Repositories = {
  listTenants(): Promise<readonly Tenant[]>;
  insertTenant(tenant: Tenant): Promise<void>;
  findTenantByCode(code: string): Promise<Tenant | undefined>;
  findTenantById(id: TenantId): Promise<Tenant | undefined>;
  insertUser(user: User): Promise<void>;
  listUsers(tenantId: TenantId): Promise<readonly User[]>;
  findUserById(tenantId: TenantId, userId: UserId): Promise<User | undefined>;
  findUserByEmail(tenantId: TenantId, email: string): Promise<User | undefined>;
  insertCredential(credential: Credential): Promise<void>;
  listCredentials(tenantId: TenantId): Promise<readonly Credential[]>;
  findCredentialByPrefix(prefix: string): Promise<Credential | undefined>;
  insertTower(tower: Tower): Promise<void>;
  findTowerById(tenantId: TenantId, id: TowerId): Promise<Tower | undefined>;
  findTowerByCode(tenantId: TenantId, code: string): Promise<Tower | undefined>;
  findTowerByChainage(tenantId: TenantId, chainageKm: number): Promise<Tower | undefined>;
  listTowers(tenantId: TenantId): Promise<readonly Tower[]>;
  insertArm(arm: Arm): Promise<void>;
  saveArm(arm: Arm): Promise<void>;
  findArmById(tenantId: TenantId, id: ArmId): Promise<Arm | undefined>;
  findArmByTower(tenantId: TenantId, towerId: TowerId): Promise<Arm | undefined>;
  insertSignal(signal: Signal): Promise<void>;
  findSignalById(tenantId: TenantId, id: SignalId): Promise<Signal | undefined>;
  listSignalsForTower(tenantId: TenantId, towerId: TowerId): Promise<readonly Signal[]>;
  insertHop(hop: Hop): Promise<void>;
  findHopById(tenantId: TenantId, id: HopId): Promise<Hop | undefined>;
  findHopByPair(
    tenantId: TenantId,
    fromTowerId: TowerId,
    toTowerId: TowerId,
  ): Promise<Hop | undefined>;
  listHops(tenantId: TenantId): Promise<readonly Hop[]>;
  insertMessage(message: Message): Promise<void>;
  saveMessage(message: Message): Promise<void>;
  findMessageById(tenantId: TenantId, id: MessageId): Promise<Message | undefined>;
  listMessages(tenantId: TenantId): Promise<readonly Message[]>;
  insertFogHold(hold: FogHold): Promise<void>;
  saveFogHold(hold: FogHold): Promise<void>;
  findFogHoldById(tenantId: TenantId, id: FogHoldId): Promise<FogHold | undefined>;
  findOpenFogHoldForTower(tenantId: TenantId, towerId: TowerId): Promise<FogHold | undefined>;
  listFogHolds(tenantId: TenantId): Promise<readonly FogHold[]>;
  insertAudit(entry: AuditEntry): Promise<void>;
  listAudit(tenantId: TenantId): Promise<readonly AuditEntry[]>;
};

export function createRepositories(db: Db): Repositories {
  return {
    async listTenants() {
      return (await db.selectFrom('oa_tenants').selectAll().execute()).map(mapTenant);
    },
    async insertTenant(tenant) {
      await db
        .insertInto('oa_tenants')
        .values({
          id: tenant.id,
          code: tenant.code,
          name: tenant.name,
          locality: tenant.locality,
          created_at: tenant.createdAt,
        })
        .execute();
    },
    async findTenantByCode(code) {
      const row = await db
        .selectFrom('oa_tenants')
        .selectAll()
        .where('code', '=', code)
        .executeTakeFirst();
      return row === undefined ? undefined : mapTenant(row);
    },
    async findTenantById(id) {
      const row = await db
        .selectFrom('oa_tenants')
        .selectAll()
        .where('id', '=', id)
        .executeTakeFirst();
      return row === undefined ? undefined : mapTenant(row);
    },
    async insertUser(user) {
      await db
        .insertInto('oa_users')
        .values({
          id: user.id,
          tenant_id: user.tenantId,
          email: user.email,
          display_name: user.displayName,
          role: user.role,
          active: user.active ? 1 : 0,
          created_at: user.createdAt,
        })
        .execute();
    },
    async listUsers(tenantId) {
      const rows = await db
        .selectFrom('oa_users')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .orderBy('email', 'asc')
        .execute();
      return rows.map(mapUser);
    },
    async findUserById(tenantId, userId) {
      const row = await db
        .selectFrom('oa_users')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('id', '=', userId)
        .executeTakeFirst();
      return row === undefined ? undefined : mapUser(row);
    },
    async findUserByEmail(tenantId, email) {
      const row = await db
        .selectFrom('oa_users')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('email', '=', email.toLowerCase())
        .executeTakeFirst();
      return row === undefined ? undefined : mapUser(row);
    },
    async insertCredential(credential) {
      await db
        .insertInto('oa_credentials')
        .values({
          id: credential.id,
          tenant_id: credential.tenantId,
          user_id: credential.userId,
          key_prefix: credential.keyPrefix,
          secret_hash: credential.secretHash,
          label: credential.label,
          revoked: credential.revoked ? 1 : 0,
          created_at: credential.createdAt,
        })
        .execute();
    },
    async listCredentials(tenantId) {
      const rows = await db
        .selectFrom('oa_credentials')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .execute();
      return rows.map(mapCredential);
    },
    async findCredentialByPrefix(prefix) {
      const row = await db
        .selectFrom('oa_credentials')
        .selectAll()
        .where('key_prefix', '=', prefix)
        .executeTakeFirst();
      return row === undefined ? undefined : mapCredential(row);
    },
    async insertTower(tower) {
      await db
        .insertInto('oa_towers')
        .values({
          id: tower.id,
          tenant_id: tower.tenantId,
          code: tower.code,
          name: tower.name,
          locality: tower.locality,
          chainage_km: tower.chainageKm,
          created_at: tower.createdAt,
        })
        .execute();
    },
    async findTowerById(tenantId, id) {
      const row = await db
        .selectFrom('oa_towers')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('id', '=', id)
        .executeTakeFirst();
      return row === undefined ? undefined : mapTower(row);
    },
    async findTowerByCode(tenantId, code) {
      const row = await db
        .selectFrom('oa_towers')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('code', '=', code)
        .executeTakeFirst();
      return row === undefined ? undefined : mapTower(row);
    },
    async findTowerByChainage(tenantId, chainageKm) {
      const row = await db
        .selectFrom('oa_towers')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('chainage_km', '=', chainageKm)
        .executeTakeFirst();
      return row === undefined ? undefined : mapTower(row);
    },
    async listTowers(tenantId) {
      const rows = await db
        .selectFrom('oa_towers')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .orderBy('chainage_km', 'asc')
        .execute();
      return rows.map(mapTower);
    },
    async insertArm(arm) {
      await db
        .insertInto('oa_arms')
        .values({
          id: arm.id,
          tenant_id: arm.tenantId,
          tower_id: arm.towerId,
          upper_pos: arm.upperPos,
          lower_pos: arm.lowerPos,
          created_at: arm.createdAt,
          updated_at: arm.updatedAt,
        })
        .execute();
    },
    async saveArm(arm) {
      await db
        .updateTable('oa_arms')
        .set({
          upper_pos: arm.upperPos,
          lower_pos: arm.lowerPos,
          updated_at: arm.updatedAt,
        })
        .where('tenant_id', '=', arm.tenantId)
        .where('id', '=', arm.id)
        .execute();
    },
    async findArmById(tenantId, id) {
      const row = await db
        .selectFrom('oa_arms')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('id', '=', id)
        .executeTakeFirst();
      return row === undefined ? undefined : mapArm(row);
    },
    async findArmByTower(tenantId, towerId) {
      const row = await db
        .selectFrom('oa_arms')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('tower_id', '=', towerId)
        .executeTakeFirst();
      return row === undefined ? undefined : mapArm(row);
    },
    async insertSignal(signal) {
      await db
        .insertInto('oa_signals')
        .values({
          id: signal.id,
          tenant_id: signal.tenantId,
          tower_id: signal.towerId,
          upper_pos: signal.upperPos,
          lower_pos: signal.lowerPos,
          code: signal.code,
          created_at: signal.createdAt,
        })
        .execute();
    },
    async findSignalById(tenantId, id) {
      const row = await db
        .selectFrom('oa_signals')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('id', '=', id)
        .executeTakeFirst();
      return row === undefined ? undefined : mapSignal(row);
    },
    async listSignalsForTower(tenantId, towerId) {
      const rows = await db
        .selectFrom('oa_signals')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('tower_id', '=', towerId)
        .orderBy('created_at', 'asc')
        .execute();
      return rows.map(mapSignal);
    },
    async insertHop(hop) {
      await db
        .insertInto('oa_hops')
        .values({
          id: hop.id,
          tenant_id: hop.tenantId,
          from_tower_id: hop.fromTowerId,
          to_tower_id: hop.toTowerId,
          distance_km: hop.distanceKm,
          delay_min: hop.delayMin,
          created_at: hop.createdAt,
        })
        .execute();
    },
    async findHopById(tenantId, id) {
      const row = await db
        .selectFrom('oa_hops')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('id', '=', id)
        .executeTakeFirst();
      return row === undefined ? undefined : mapHop(row);
    },
    async findHopByPair(tenantId, fromTowerId, toTowerId) {
      const row = await db
        .selectFrom('oa_hops')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('from_tower_id', '=', fromTowerId)
        .where('to_tower_id', '=', toTowerId)
        .executeTakeFirst();
      return row === undefined ? undefined : mapHop(row);
    },
    async listHops(tenantId) {
      const rows = await db
        .selectFrom('oa_hops')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .orderBy('created_at', 'asc')
        .execute();
      return rows.map(mapHop);
    },
    async insertMessage(message) {
      await db
        .insertInto('oa_messages')
        .values({
          id: message.id,
          tenant_id: message.tenantId,
          origin_id: message.originId,
          dest_id: message.destId,
          glyphs_json: JSON.stringify(message.glyphs),
          checksum: message.checksum,
          status: message.status,
          created_at: message.createdAt,
          updated_at: message.updatedAt,
        })
        .execute();
    },
    async saveMessage(message) {
      await db
        .updateTable('oa_messages')
        .set({
          glyphs_json: JSON.stringify(message.glyphs),
          checksum: message.checksum,
          status: message.status,
          updated_at: message.updatedAt,
        })
        .where('tenant_id', '=', message.tenantId)
        .where('id', '=', message.id)
        .execute();
    },
    async findMessageById(tenantId, id) {
      const row = await db
        .selectFrom('oa_messages')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('id', '=', id)
        .executeTakeFirst();
      return row === undefined ? undefined : mapMessage(row);
    },
    async listMessages(tenantId) {
      const rows = await db
        .selectFrom('oa_messages')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .orderBy('created_at', 'asc')
        .execute();
      return rows.map(mapMessage);
    },
    async insertFogHold(hold) {
      await db
        .insertInto('oa_fog_holds')
        .values({
          id: hold.id,
          tenant_id: hold.tenantId,
          tower_id: hold.towerId,
          reason: hold.reason,
          status: hold.status,
          opened_at: hold.openedAt,
          cleared_at: hold.clearedAt,
        })
        .execute();
    },
    async saveFogHold(hold) {
      await db
        .updateTable('oa_fog_holds')
        .set({ status: hold.status, cleared_at: hold.clearedAt })
        .where('tenant_id', '=', hold.tenantId)
        .where('id', '=', hold.id)
        .execute();
    },
    async findFogHoldById(tenantId, id) {
      const row = await db
        .selectFrom('oa_fog_holds')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('id', '=', id)
        .executeTakeFirst();
      return row === undefined ? undefined : mapFogHold(row);
    },
    async findOpenFogHoldForTower(tenantId, towerId) {
      const row = await db
        .selectFrom('oa_fog_holds')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .where('tower_id', '=', towerId)
        .where('status', '=', 'open')
        .executeTakeFirst();
      return row === undefined ? undefined : mapFogHold(row);
    },
    async listFogHolds(tenantId) {
      const rows = await db
        .selectFrom('oa_fog_holds')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .orderBy('opened_at', 'desc')
        .execute();
      return rows.map(mapFogHold);
    },
    async insertAudit(entry) {
      await db
        .insertInto('oa_audit')
        .values({
          id: entry.id,
          tenant_id: entry.tenantId,
          occurred_at: entry.occurredAt,
          actor_id: entry.actorId,
          action: entry.action,
          subject_type: entry.subjectType,
          subject_id: entry.subjectId,
          summary: entry.summary,
          metadata_json: JSON.stringify(entry.metadata),
        })
        .execute();
    },
    async listAudit(tenantId) {
      const rows = await db
        .selectFrom('oa_audit')
        .selectAll()
        .where('tenant_id', '=', tenantId)
        .orderBy('occurred_at', 'desc')
        .execute();
      return rows.map(mapAudit);
    },
  };
}
