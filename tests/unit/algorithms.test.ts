import { describe, expect, it } from 'vitest';
import { ID_PREFIXES, ValidationError } from '@opticarm/core';
import {
  checksum64,
  decodeLower,
  decodeUpper,
  encodeGlyph,
  hopDelayMin,
  parseArmPosition,
  parseChainageKm,
  parseDistanceKm,
  parseGlyphCode,
} from '@opticarm/domain';

describe('integer telegraph algorithms', () => {
  it('encodes glyph 3,5 as 29', () => {
    expect(encodeGlyph(3, 5)).toBe(29);
  });

  it('decodes glyph 29 to upper 3 and lower 5', () => {
    expect(decodeUpper(29)).toBe(3);
    expect(decodeLower(29)).toBe(5);
  });

  it('encodes rest arms as zero', () => {
    expect(encodeGlyph(0, 0)).toBe(0);
  });

  it('encodes fully raised arms as 63', () => {
    expect(encodeGlyph(7, 7)).toBe(63);
  });

  it('rejects arm positions outside 0..7', () => {
    expect(() => parseArmPosition(-1)).toThrow(ValidationError);
    expect(() => parseArmPosition(8)).toThrow(ValidationError);
    expect(() => encodeGlyph(8, 0)).toThrow(ValidationError);
  });

  it('checksums 29, 8, 0 as 37', () => {
    expect(checksum64([29, 8, 0])).toBe(37);
  });

  it('checksums a single rest glyph as zero', () => {
    expect(checksum64([0])).toBe(0);
  });

  it('wraps checksum at 64', () => {
    expect(checksum64([63, 1])).toBe(0);
  });

  it('computes hop delay 230 km as 70 minutes', () => {
    expect(hopDelayMin(230)).toBe(70);
  });

  it('computes hop delay 1 km as 1 minute', () => {
    expect(hopDelayMin(1)).toBe(1);
  });

  it('computes hop delay 10 km as 4 minutes', () => {
    expect(hopDelayMin(10)).toBe(4);
  });

  it('rejects distance outside 1..500', () => {
    expect(() => parseDistanceKm(0)).toThrow(ValidationError);
    expect(() => parseDistanceKm(501)).toThrow(ValidationError);
  });

  it('rejects chainage outside 0..5000', () => {
    expect(() => parseChainageKm(-1)).toThrow(ValidationError);
    expect(() => parseChainageKm(5001)).toThrow(ValidationError);
  });

  it('rejects glyph codes outside 0..63', () => {
    expect(() => parseGlyphCode(-1)).toThrow(ValidationError);
    expect(() => parseGlyphCode(64)).toThrow(ValidationError);
  });

  it('keeps tower id prefix tow', () => {
    expect(ID_PREFIXES.TowerId).toBe('tow');
  });
});
