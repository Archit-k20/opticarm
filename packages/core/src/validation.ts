/**
 * Shared input checks.
 */

import { ValidationError } from './errors.js';

export function requireString(value: unknown, label: string, max = 256): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`${label} must be a string`, { details: { label } });
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(`${label} must be non-empty`, { details: { label } });
  }
  if (trimmed.length > max) {
    throw new ValidationError(`${label} exceeds ${max} characters`, {
      details: { label, length: trimmed.length, max },
    });
  }
  return trimmed;
}

export function optionalString(value: unknown, label: string, max = 256): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  return requireString(value, label, max);
}

export function requireInt(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new ValidationError(`${label} must be an integer`, { details: { label, value } });
  }
  if (value < min || value > max) {
    throw new ValidationError(`${label} must be between ${min} and ${max}`, {
      details: { label, value, min, max },
    });
  }
  return value;
}

export function requireEnum<T extends string>(
  value: unknown,
  label: string,
  allowed: readonly T[],
): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw new ValidationError(`${label} is not a recognised value`, {
      details: { label, value, allowed },
    });
  }
  return value as T;
}

export function normalizeCode(value: string): string {
  const trimmed = value.trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(trimmed)) {
    throw new ValidationError('Code must be 2-32 characters of A-Z, 0-9, underscore or hyphen', {
      details: { value },
    });
  }
  return trimmed;
}

export function requireEmail(value: unknown, label: string): string {
  const text = requireString(value, label, 320);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    throw new ValidationError(`${label} must be an email address`, {
      details: { label, value: text },
    });
  }
  return text.toLowerCase();
}

export function requireBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') {
    throw new ValidationError(`${label} must be a boolean`, { details: { label, value } });
  }
  return value;
}

export const requireIntegerInRange = requireInt;
