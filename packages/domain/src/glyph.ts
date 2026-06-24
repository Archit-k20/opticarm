import { parseArmPosition } from './arm-position.js';
import { parseGlyphCode } from './glyph-code.js';

export function encodeGlyph(upperPos: number, lowerPos: number): number {
  const upper = parseArmPosition(upperPos, 'upperPos');
  const lower = parseArmPosition(lowerPos, 'lowerPos');
  return upper * 8 + lower;
}

export function decodeUpper(code: number): number {
  return Math.trunc(parseGlyphCode(code) / 8);
}

export function decodeLower(code: number): number {
  return parseGlyphCode(code) % 8;
}
