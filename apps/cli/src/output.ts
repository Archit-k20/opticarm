/**
 * CLI output sink so tests can capture stdout without a child process.
 */

import { isOpticarmError } from '@opticarm/core';

export type OutputSink = {
  out(line: string): void;
  err(line: string): void;
};

export const processSink: OutputSink = {
  out(line) {
    console.log(line);
  },
  err(line) {
    console.error(line);
  },
};

export function emitJson(sink: OutputSink, value: unknown): void {
  sink.out(JSON.stringify(value));
}

export function emitError(sink: OutputSink, json: boolean, error: unknown): void {
  const payload = isOpticarmError(error)
    ? { code: error.code, message: error.message, details: error.details }
    : { code: 'unexpected_failure', message: String(error), details: {} };
  if (json) {
    sink.err(JSON.stringify(payload));
    return;
  }
  sink.err(`${payload.code}: ${payload.message}`);
}
