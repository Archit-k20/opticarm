import { assertValid } from '@opticarm/core';
import { checksum64 } from './checksum.js';
import { parseGlyphCode } from './glyph-code.js';

export type MessagePayload = {
  readonly glyphs: readonly number[];
  readonly checksum: number;
};

export function buildMessagePayload(glyphs: readonly number[]): MessagePayload {
  assertValid(glyphs.length > 0, 'A message must include at least one glyph');
  const codes = glyphs.map((code, index) => parseGlyphCode(code, `glyphs[${index}]`));
  return { glyphs: codes, checksum: checksum64(codes) };
}
