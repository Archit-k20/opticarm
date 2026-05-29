/**
 * Typed failures shared by every Opticarm package.
 */

export type ErrorDetails = Readonly<Record<string, unknown>>;

export type OpticarmErrorOptions = {
  readonly details?: ErrorDetails;
  readonly cause?: unknown;
};

export class OpticarmError extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly details: ErrorDetails;

  constructor(
    message: string,
    code: string,
    httpStatus: number,
    options: OpticarmErrorOptions = {},
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = options.details ?? {};
    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }

  toJSON(): { code: string; message: string; details: ErrorDetails } {
    return { code: this.code, message: this.message, details: this.details };
  }
}

export class ValidationError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'validation_error', 400, options);
  }
}

export class NotFoundError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'not_found', 404, options);
  }
}

export class ConflictError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'conflict', 409, options);
  }
}

export class RuleViolationError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'rule_violation', 422, options);
  }
}

export class IllegalTransitionError extends OpticarmError {
  readonly from: string;
  readonly to: string;

  constructor(from: string, to: string, options: OpticarmErrorOptions = {}) {
    super(`Illegal transition ${from} -> ${to}`, 'illegal_transition', 422, {
      ...options,
      details: { ...(options.details ?? {}), from, to },
    });
    this.from = from;
    this.to = to;
  }
}

export class UnauthorizedError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'unauthorized', 401, options);
  }
}

export class ForbiddenError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'forbidden', 403, options);
  }
}

export class CapacityError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'capacity_exceeded', 409, options);
  }
}

export class UnexpectedFailureError extends OpticarmError {
  constructor(message: string, options: OpticarmErrorOptions = {}) {
    super(message, 'unexpected_failure', 500, options);
  }
}

export function isOpticarmError(value: unknown): value is OpticarmError {
  return value instanceof OpticarmError;
}

export function toOpticarmError(value: unknown): OpticarmError {
  if (isOpticarmError(value)) {
    return value;
  }
  if (value instanceof Error) {
    return new UnexpectedFailureError(value.message, { cause: value });
  }
  return new UnexpectedFailureError('Unknown error', { details: { raw: String(value) } });
}

export function assertValid(
  condition: boolean,
  message: string,
  details?: ErrorDetails,
): asserts condition {
  if (!condition) {
    throw new ValidationError(message, details === undefined ? {} : { details });
  }
}

export function assertRule(
  condition: boolean,
  message: string,
  details?: ErrorDetails,
): asserts condition {
  if (!condition) {
    throw new RuleViolationError(message, details === undefined ? {} : { details });
  }
}
