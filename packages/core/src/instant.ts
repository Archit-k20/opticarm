/** Canonical UTC instants. */

import { tag, type Nominal } from './nominal.js';
import { ValidationError } from './errors.js';

export type Instant = Nominal<string, 'Instant'>;
const INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function instantFromEpochMillis(millis: number): Instant {
  if (!Number.isInteger(millis))
    throw new ValidationError('Epoch milliseconds must be an integer', { details: { millis } });
  return tag(new Date(millis).toISOString(), 'Instant');
}
export function parseInstant(raw: string): Instant {
  if (!INSTANT_RE.test(raw))
    throw new ValidationError('Instant must be UTC ISO-8601 with milliseconds', {
      details: { raw },
    });
  const millis = Date.parse(raw);
  if (!Number.isFinite(millis))
    throw new ValidationError('Instant is not a valid calendar time', { details: { raw } });
  const canonical = new Date(millis).toISOString();
  if (canonical !== raw)
    throw new ValidationError('Instant is not in canonical UTC form', {
      details: { raw, canonical },
    });
  return tag(raw, 'Instant');
}
export function tryParseInstant(raw: string): Instant | undefined {
  try {
    return parseInstant(raw);
  } catch {
    return undefined;
  }
}
export const epochMillis = (instant: Instant): number => Date.parse(instant);
export function addMillis(instant: Instant, millis: number): Instant {
  if (!Number.isInteger(millis))
    throw new ValidationError('Millisecond offset must be an integer', { details: { millis } });
  return instantFromEpochMillis(epochMillis(instant) + millis);
}
export const compareInstants = (left: Instant, right: Instant): number =>
  epochMillis(left) - epochMillis(right);
export const minInstant = (left: Instant, right: Instant): Instant =>
  compareInstants(left, right) <= 0 ? left : right;
export const maxInstant = (left: Instant, right: Instant): Instant =>
  compareInstants(left, right) >= 0 ? left : right;
export const dateOnlyOf = (instant: Instant): string => instant.slice(0, 10);
export const isBefore = (left: Instant, right: Instant): boolean =>
  compareInstants(left, right) < 0;
export const isAfter = (left: Instant, right: Instant): boolean => compareInstants(left, right) > 0;
export const isSameOrBefore = (left: Instant, right: Instant): boolean =>
  compareInstants(left, right) <= 0;
export const compareInstant = compareInstants;
export function addHours(instant: Instant, hours: number): Instant {
  if (!Number.isInteger(hours))
    throw new ValidationError('Hour offset must be an integer', { details: { hours } });
  return addMillis(instant, hours * 3_600_000);
}
