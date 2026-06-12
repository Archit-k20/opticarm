/**
 * Explicit success or rejection for composed checks.
 */

export type Pass<T> = { readonly pass: true; readonly value: T };
export type Fail<E> = { readonly pass: false; readonly error: E };
export type Outcome<T, E> = Pass<T> | Fail<E>;

export function pass<T>(value: T): Pass<T> {
  return { pass: true, value };
}

export function fail<E>(error: E): Fail<E> {
  return { pass: false, error };
}

export function isPass<T, E>(outcome: Outcome<T, E>): outcome is Pass<T> {
  return outcome.pass;
}

export function isFail<T, E>(outcome: Outcome<T, E>): outcome is Fail<E> {
  return !outcome.pass;
}

export function mapPass<T, U, E>(outcome: Outcome<T, E>, mapper: (value: T) => U): Outcome<U, E> {
  return outcome.pass ? pass(mapper(outcome.value)) : outcome;
}

export function mapFail<T, E, F>(outcome: Outcome<T, E>, mapper: (error: E) => F): Outcome<T, F> {
  return outcome.pass ? outcome : fail(mapper(outcome.error));
}

export function thenPass<T, U, E>(
  outcome: Outcome<T, E>,
  next: (value: T) => Outcome<U, E>,
): Outcome<U, E> {
  return outcome.pass ? next(outcome.value) : outcome;
}

export function unwrapPass<T, E>(outcome: Outcome<T, E>, message?: string): T {
  if (outcome.pass) {
    return outcome.value;
  }
  const suffix = typeof outcome.error === 'string' ? outcome.error : JSON.stringify(outcome.error);
  throw new Error(message ?? `unwrapPass called on Fail: ${suffix}`);
}

export function unwrapPassOr<T, E>(outcome: Outcome<T, E>, fallback: T): T {
  return outcome.pass ? outcome.value : fallback;
}

export function collectPass<T, E>(outcomes: ReadonlyArray<Outcome<T, E>>): Outcome<T[], E> {
  const values: T[] = [];
  for (const outcome of outcomes) {
    if (!outcome.pass) {
      return outcome;
    }
    values.push(outcome.value);
  }
  return pass(values);
}

export function foldOutcome<T, E, U>(
  outcome: Outcome<T, E>,
  arms: { readonly pass: (value: T) => U; readonly fail: (error: E) => U },
): U {
  return outcome.pass ? arms.pass(outcome.value) : arms.fail(outcome.error);
}
