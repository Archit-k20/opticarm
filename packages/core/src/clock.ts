/** Injected clock. */

import { ValidationError } from './errors.js';
import {
  addMillis,
  epochMillis,
  parseInstant,
  instantFromEpochMillis,
  type Instant,
} from './instant.js';

export type Clock = { now(): Instant; nowMillis(): number };
export const wallClock: Clock = {
  now: () => instantFromEpochMillis(Date.now()),
  nowMillis: () => Date.now(),
};
export type SteppableClock = Clock & {
  stepMillis(millis: number): Instant;
  stepHours(hours: number): Instant;
  jumpTo(next: Instant | string): Instant;
};

export function createFrozenClock(start: Instant | string): SteppableClock {
  let current = typeof start === 'string' ? parseInstant(start) : start;
  return {
    now: () => current,
    nowMillis: () => epochMillis(current),
    stepMillis(millis) {
      if (!Number.isInteger(millis) || millis < 0)
        throw new ValidationError('Clock step must be a non-negative integer of milliseconds', {
          details: { millis },
        });
      current = addMillis(current, millis);
      return current;
    },
    stepHours(hours) {
      if (!Number.isInteger(hours) || hours < 0)
        throw new ValidationError('Clock step must be a non-negative integer of hours', {
          details: { hours },
        });
      current = addMillis(current, hours * 3_600_000);
      return current;
    },
    jumpTo(next) {
      const parsed = typeof next === 'string' ? parseInstant(next) : next;
      if (epochMillis(parsed) < epochMillis(current))
        throw new ValidationError('Clock must not move backwards', {
          details: { from: current, to: parsed },
        });
      current = parsed;
      return current;
    },
  };
}

export function createQueuedClock(script: readonly (Instant | string)[]): Clock {
  if (script.length === 0) throw new ValidationError('Queued clock requires at least one instant');
  const instants = script.map((value) => (typeof value === 'string' ? parseInstant(value) : value));
  const last = instants[instants.length - 1] as Instant;
  let index = 0;
  const read = (): Instant => {
    const value = instants[index] ?? last;
    if (index < instants.length - 1) index += 1;
    return value;
  };
  return { now: read, nowMillis: () => epochMillis(read()) };
}
