import { CHECKSUM_MODULUS } from './types.js';
import { parseGlyphCode } from './glyph-code.js';

export function checksum64(codes: readonly number[]): number {
  let sum = 0;
  for (const code of codes) {
    sum += parseGlyphCode(code);
  }
  return sum % CHECKSUM_MODULUS;
}
