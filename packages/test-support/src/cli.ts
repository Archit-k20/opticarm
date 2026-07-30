import { runCli, type OutputSink } from '@opticarm/cli';

export type Captured = {
  readonly stdout: string[];
  readonly stderr: string[];
  readonly code: number;
};

export async function captureCli(argv: readonly string[]): Promise<Captured> {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const sink: OutputSink = {
    out(line) {
      stdout.push(line);
    },
    err(line) {
      stderr.push(line);
    },
  };
  const code = await runCli(argv, sink);
  return { stdout, stderr, code };
}
