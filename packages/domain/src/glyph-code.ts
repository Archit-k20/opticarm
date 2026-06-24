import { requireInt } from '@opticarm/core';
import { GLYPH_CODE_MAX, GLYPH_CODE_MIN } from './types.js';

export function parseGlyphCode(value: unknown, label = 'glyph code'): number {
  return requireInt(value, label, GLYPH_CODE_MIN, GLYPH_CODE_MAX);
}
