import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { captureCli } from '@opticarm/test-support';

describe('CLI telegraph commands', () => {
  let dir = '';
  let db = '';

  afterEach(async () => {
    if (dir !== '') {
      await rm(dir, { recursive: true, force: true });
      dir = '';
    }
  });

  async function boot(): Promise<{ apiKey: string; tenant: string }> {
    dir = await mkdtemp(join(tmpdir(), 'oa-cli-'));
    db = join(dir, 'opticarm.sqlite');
    await captureCli(['--database', db, 'db', 'init']);
    const created = await captureCli([
      '--database',
      db,
      'tenant',
      'create',
      '--code',
      'NORD',
      '--name',
      'Ligne du Nord',
      '--locality',
      'France',
      '--email',
      'admin@opticarm.test',
    ]);
    expect(created.code).toBe(0);
    const body = JSON.parse(created.stdout.join('\n')) as { apiKey: string; tenantCode: string };
    return { apiKey: body.apiKey, tenant: body.tenantCode };
  }

  it('reports health without authentication', async () => {
    dir = await mkdtemp(join(tmpdir(), 'oa-cli-'));
    db = join(dir, 'opticarm.sqlite');
    const captured = await captureCli(['--database', db, 'health']);
    expect(captured.code).toBe(0);
    const body = JSON.parse(captured.stdout.join('\n')) as { live: { ok: boolean } };
    expect(body.live.ok).toBe(true);
  });

  it('creates Lille and Paris then a hop on a file database', async () => {
    const { apiKey, tenant } = await boot();
    const lilleOut = await captureCli([
      '--database',
      db,
      'tower',
      'create',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--code',
      'LILLE',
      '--name',
      'Lille',
      '--locality',
      'Lille',
      '--chainage',
      '0',
    ]);
    expect(lilleOut.code).toBe(0);
    const lilleId = (JSON.parse(lilleOut.stdout.join('\n')) as { tower: { id: string } }).tower.id;
    const parisOut = await captureCli([
      '--database',
      db,
      'tower',
      'create',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--code',
      'PARIS',
      '--name',
      'Paris',
      '--locality',
      'Paris',
      '--chainage',
      '230',
    ]);
    const parisId = (JSON.parse(parisOut.stdout.join('\n')) as { tower: { id: string } }).tower.id;
    const hopOut = await captureCli([
      '--database',
      db,
      'hop',
      'create',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--from',
      lilleId,
      '--to',
      parisId,
      '--distance',
      '230',
    ]);
    expect(hopOut.code).toBe(0);
    expect(
      (JSON.parse(hopOut.stdout.join('\n')) as { hop: { delayMin: number } }).hop.delayMin,
    ).toBe(70);
  });

  it('records a signal and drafts a message through sequential commands', async () => {
    const { apiKey, tenant } = await boot();
    const lilleOut = await captureCli([
      '--database',
      db,
      'tower',
      'create',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--code',
      'LILLE',
      '--name',
      'Lille',
      '--locality',
      'Lille',
      '--chainage',
      '0',
    ]);
    const parisOut = await captureCli([
      '--database',
      db,
      'tower',
      'create',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--code',
      'PARIS',
      '--name',
      'Paris',
      '--locality',
      'Paris',
      '--chainage',
      '230',
    ]);
    const lilleId = (JSON.parse(lilleOut.stdout.join('\n')) as { tower: { id: string } }).tower.id;
    const parisId = (JSON.parse(parisOut.stdout.join('\n')) as { tower: { id: string } }).tower.id;
    await captureCli([
      '--database',
      db,
      'hop',
      'create',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--from',
      lilleId,
      '--to',
      parisId,
      '--distance',
      '230',
    ]);
    const signalOut = await captureCli([
      '--database',
      db,
      'signal',
      'record',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--tower-id',
      lilleId,
      '--upper',
      '3',
      '--lower',
      '5',
    ]);
    expect(
      (JSON.parse(signalOut.stdout.join('\n')) as { signal: { code: number } }).signal.code,
    ).toBe(29);
    const messageOut = await captureCli([
      '--database',
      db,
      'message',
      'create',
      '--tenant',
      tenant,
      '--api-key',
      apiKey,
      '--origin',
      lilleId,
      '--dest',
      parisId,
      '--glyphs',
      '29,8,0',
    ]);
    expect(
      (JSON.parse(messageOut.stdout.join('\n')) as { message: { checksum: number } }).message
        .checksum,
    ).toBe(37);
  });

  it('emits flat JSON on stderr when --json is set', async () => {
    dir = await mkdtemp(join(tmpdir(), 'oa-cli-'));
    db = join(dir, 'opticarm.sqlite');
    const captured = await captureCli([
      '--json',
      '--database',
      db,
      'tower',
      'list',
      '--tenant',
      'MISSING',
      '--api-key',
      'oa_BADBADBADB_BADBADBADBADBADBADBADBADBADBADBA',
    ]);
    expect(captured.code).toBe(1);
    expect(captured.stderr).toHaveLength(1);
    const payload = JSON.parse(captured.stderr[0] ?? '{}') as { code: string };
    expect(typeof payload.code).toBe('string');
  });
});
