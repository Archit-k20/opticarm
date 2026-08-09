/**
 * Map Opticarm errors onto HTTP responses.
 */

import { isOpticarmError } from '@opticarm/core';
import { ZodError } from 'zod';

export type ErrorBody = {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details: Readonly<Record<string, unknown>>;
    readonly requestId: string;
  };
};

export function toErrorResponse(
  error: unknown,
  requestId: string,
): { readonly status: number; readonly body: ErrorBody } {
  if (error instanceof ZodError) {
    return {
      status: 400,
      body: {
        error: {
          code: 'validation_error',
          message: 'Invalid request',
          details: {},
          requestId,
        },
      },
    };
  }
  if (isOpticarmError(error)) {
    return {
      status: error.httpStatus,
      body: {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
          requestId,
        },
      },
    };
  }
  return {
    status: 500,
    body: {
      error: {
        code: 'unexpected_failure',
        message: 'Unexpected server error',
        details: {},
        requestId,
      },
    },
  };
}
