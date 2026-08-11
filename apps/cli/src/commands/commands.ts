/** CLI command definitions. Every action delegates to the application facade. */

import { Command } from 'commander';
import { CLI_LABELS } from '@opticarm/domain';
import type { OutputSink } from '../output.js';
import { emitJson } from '../output.js';
import { openCliApp, principalFor, type CliOverrides } from '../runtime.js';

function authFlags(cmd: Command): Command {
  return cmd.requiredOption('--tenant <code>').requiredOption('--api-key <key>');
}

const intArg = (value: string): number => Number.parseInt(value, 10);

const glyphsArg = (value: string): readonly number[] =>
  value.split(',').map((part) => intArg(part.trim()));

export function buildDbCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.db);
  cmd.description('Database maintenance');
  cmd.command('init').action(async () => {
    const app = openCliApp(overrides);
    try {
      emitJson(sink, app.migrate());
    } finally {
      await app.close();
    }
  });
  return cmd;
}

export function buildHealthCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.health);
  cmd.action(async () => {
    const app = openCliApp(overrides);
    try {
      emitJson(sink, { live: app.health.live(), ready: app.health.ready() });
    } finally {
      await app.close();
    }
  });
  return cmd;
}

export function buildTenantCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.tenant);
  cmd
    .command('create')
    .requiredOption('--code <code>')
    .requiredOption('--name <name>')
    .requiredOption('--locality <locality>')
    .requiredOption('--email <email>')
    .option('--admin-name <name>', 'Admin display name', 'Admin')
    .action(
      async (opts: {
        code: string;
        name: string;
        locality: string;
        email: string;
        adminName: string;
      }) => {
        const app = openCliApp(overrides);
        try {
          emitJson(
            sink,
            await app.auth.bootstrap({
              code: opts.code,
              name: opts.name,
              locality: opts.locality,
              adminEmail: opts.email,
              adminName: opts.adminName,
            }),
          );
        } finally {
          await app.close();
        }
      },
    );
  return cmd;
}

export function buildTowerCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.tower);
  authFlags(
    cmd
      .command('create')
      .requiredOption('--code <code>')
      .requiredOption('--name <name>')
      .requiredOption('--locality <locality>')
      .requiredOption('--chainage <km>'),
  ).action(
    async (opts: {
      tenant: string;
      apiKey: string;
      code: string;
      name: string;
      locality: string;
      chainage: string;
    }) => {
      const app = openCliApp(overrides);
      try {
        const principal = await principalFor(app, opts.tenant, opts.apiKey);
        emitJson(sink, {
          tower: await app.towers.createTower(principal, {
            code: opts.code,
            name: opts.name,
            locality: opts.locality,
            chainageKm: intArg(opts.chainage),
          }),
        });
      } finally {
        await app.close();
      }
    },
  );
  authFlags(cmd.command('list')).action(async (opts: { tenant: string; apiKey: string }) => {
    const app = openCliApp(overrides);
    try {
      const principal = await principalFor(app, opts.tenant, opts.apiKey);
      emitJson(sink, { towers: await app.towers.listTowers(principal) });
    } finally {
      await app.close();
    }
  });
  return cmd;
}

export function buildArmCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.arm);
  authFlags(
    cmd
      .command('set')
      .requiredOption('--tower-id <id>')
      .requiredOption('--upper <pos>')
      .requiredOption('--lower <pos>'),
  ).action(
    async (opts: {
      tenant: string;
      apiKey: string;
      towerId: string;
      upper: string;
      lower: string;
    }) => {
      const app = openCliApp(overrides);
      try {
        const principal = await principalFor(app, opts.tenant, opts.apiKey);
        emitJson(sink, {
          arm: await app.arms.setArms(principal, opts.towerId, {
            upperPos: intArg(opts.upper),
            lowerPos: intArg(opts.lower),
          }),
        });
      } finally {
        await app.close();
      }
    },
  );
  return cmd;
}

export function buildSignalCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.signal);
  authFlags(
    cmd
      .command('record')
      .requiredOption('--tower-id <id>')
      .requiredOption('--upper <pos>')
      .requiredOption('--lower <pos>'),
  ).action(
    async (opts: {
      tenant: string;
      apiKey: string;
      towerId: string;
      upper: string;
      lower: string;
    }) => {
      const app = openCliApp(overrides);
      try {
        const principal = await principalFor(app, opts.tenant, opts.apiKey);
        emitJson(sink, {
          signal: await app.signals.record(principal, {
            towerId: opts.towerId,
            upperPos: intArg(opts.upper),
            lowerPos: intArg(opts.lower),
          }),
        });
      } finally {
        await app.close();
      }
    },
  );
  return cmd;
}

export function buildHopCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.hop);
  authFlags(
    cmd
      .command('create')
      .requiredOption('--from <id>')
      .requiredOption('--to <id>')
      .requiredOption('--distance <km>'),
  ).action(
    async (opts: {
      tenant: string;
      apiKey: string;
      from: string;
      to: string;
      distance: string;
    }) => {
      const app = openCliApp(overrides);
      try {
        const principal = await principalFor(app, opts.tenant, opts.apiKey);
        emitJson(sink, {
          hop: await app.hops.create(principal, {
            fromTowerId: opts.from,
            toTowerId: opts.to,
            distanceKm: intArg(opts.distance),
          }),
        });
      } finally {
        await app.close();
      }
    },
  );
  return cmd;
}

export function buildMessageCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.message);
  authFlags(
    cmd
      .command('create')
      .requiredOption('--origin <id>')
      .requiredOption('--dest <id>')
      .requiredOption('--glyphs <csv>'),
  ).action(
    async (opts: {
      tenant: string;
      apiKey: string;
      origin: string;
      dest: string;
      glyphs: string;
    }) => {
      const app = openCliApp(overrides);
      try {
        const principal = await principalFor(app, opts.tenant, opts.apiKey);
        emitJson(sink, {
          message: await app.messages.create(principal, {
            originId: opts.origin,
            destId: opts.dest,
            glyphs: glyphsArg(opts.glyphs),
          }),
        });
      } finally {
        await app.close();
      }
    },
  );
  for (const action of ['dispatch', 'relay', 'deliver', 'cancel'] as const) {
    authFlags(cmd.command(action).requiredOption('--message-id <id>')).action(
      async (opts: { tenant: string; apiKey: string; messageId: string }) => {
        const app = openCliApp(overrides);
        try {
          const principal = await principalFor(app, opts.tenant, opts.apiKey);
          emitJson(sink, { message: await app.messages[action](principal, opts.messageId) });
        } finally {
          await app.close();
        }
      },
    );
  }
  return cmd;
}

export function buildFogCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.fog);
  authFlags(
    cmd.command('open').requiredOption('--tower-id <id>').requiredOption('--reason <text>'),
  ).action(async (opts: { tenant: string; apiKey: string; towerId: string; reason: string }) => {
    const app = openCliApp(overrides);
    try {
      const principal = await principalFor(app, opts.tenant, opts.apiKey);
      emitJson(sink, { fogHold: await app.fog.open(principal, opts.towerId, opts.reason) });
    } finally {
      await app.close();
    }
  });
  authFlags(cmd.command('clear').requiredOption('--hold-id <id>')).action(
    async (opts: { tenant: string; apiKey: string; holdId: string }) => {
      const app = openCliApp(overrides);
      try {
        const principal = await principalFor(app, opts.tenant, opts.apiKey);
        emitJson(sink, { fogHold: await app.fog.clear(principal, opts.holdId) });
      } finally {
        await app.close();
      }
    },
  );
  return cmd;
}

export function buildAuditCommand(sink: OutputSink, overrides: CliOverrides): Command {
  const cmd = new Command(CLI_LABELS.audit);
  authFlags(cmd).action(async (opts: { tenant: string; apiKey: string }) => {
    const app = openCliApp(overrides);
    try {
      const principal = await principalFor(app, opts.tenant, opts.apiKey);
      emitJson(sink, { entries: await app.audit.list(principal) });
    } finally {
      await app.close();
    }
  });
  return cmd;
}
