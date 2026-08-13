/** Commander program assembly. */

import { Command } from 'commander';
import { CLI_LABELS } from '@opticarm/domain';
import { emitError, processSink, type OutputSink } from './output.js';
import type { CliOverrides } from './runtime.js';
import {
  buildArmCommand,
  buildAuditCommand,
  buildDbCommand,
  buildFogCommand,
  buildHealthCommand,
  buildHopCommand,
  buildMessageCommand,
  buildSignalCommand,
  buildTenantCommand,
  buildTowerCommand,
} from './commands/commands.js';

export const CLI_VERSION = '1.0.0';

export function buildProgram(
  sink: OutputSink = processSink,
  overrides: CliOverrides = {},
): Command {
  const program = new Command(CLI_LABELS.program);
  program
    .description('Opticarm Chappe optical telegraph line operations')
    .version(CLI_VERSION)
    .option('--json', 'emit machine-readable JSON', false)
    .option('--database <file>', 'SQLite database file to use')
    .configureOutput({
      writeOut: (text) => sink.out(text.replace(/\n$/, '')),
      writeErr: (text) => sink.err(text.replace(/\n$/, '')),
    })
    .exitOverride();
  program.hook('preAction', (thisCommand) => {
    const opts = thisCommand.optsWithGlobals() as { database?: string };
    if (opts.database !== undefined) {
      overrides.databaseFile = opts.database;
    }
  });
  program.addCommand(buildDbCommand(sink, overrides));
  program.addCommand(buildTenantCommand(sink, overrides));
  program.addCommand(buildTowerCommand(sink, overrides));
  program.addCommand(buildArmCommand(sink, overrides));
  program.addCommand(buildSignalCommand(sink, overrides));
  program.addCommand(buildHopCommand(sink, overrides));
  program.addCommand(buildMessageCommand(sink, overrides));
  program.addCommand(buildFogCommand(sink, overrides));
  program.addCommand(buildAuditCommand(sink, overrides));
  program.addCommand(buildHealthCommand(sink, overrides));
  return program;
}

export async function runCli(
  argv: readonly string[],
  sink: OutputSink = processSink,
  overrides: CliOverrides = {},
): Promise<number> {
  const program = buildProgram(sink, overrides);
  const json = argv.includes('--json');
  try {
    await program.parseAsync(['node', CLI_LABELS.program, ...argv]);
    return process.exitCode === undefined ? 0 : Number(process.exitCode);
  } catch (error: unknown) {
    if (error !== null && typeof error === 'object' && 'code' in error) {
      const code = String((error as { code: unknown }).code);
      if (
        code === 'commander.helpDisplayed' ||
        code === 'commander.version' ||
        code === 'commander.help'
      ) {
        return 0;
      }
    }
    emitError(sink, json, error);
    return 1;
  }
}
