import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../..');
const PACKAGES = join(ROOT, 'packages');
const APPS = join(ROOT, 'apps');

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
    return out;
  }
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === 'node_modules' || entry === 'dist') continue;
      out.push(...walkTsFiles(full));
      continue;
    }
    if (entry.endsWith('.ts') && !entry.endsWith('.test.ts') && !entry.endsWith('.d.ts')) {
      out.push(full);
    }
  }
  return out;
}

function importLines(source: string): string[] {
  const lines: string[] = [];
  const patterns = [/from\s+['"]([^'"]+)['"]/g, /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g];
  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(source)) !== null) {
      lines.push(match[1] ?? '');
    }
  }
  return lines;
}

describe('architecture boundaries', () => {
  it('domain must not import server, cli, or storage libraries', () => {
    const files = walkTsFiles(join(PACKAGES, 'domain', 'src'));
    const forbidden = ['fastify', 'kysely', 'better-sqlite3', 'commander'];
    const violations: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const spec of importLines(source)) {
        if (forbidden.some((name) => spec === name || spec.startsWith(`${name}/`))) {
          violations.push(`${relative(ROOT, file)} -> ${spec}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('apps must not own glyph hop or delay helpers', () => {
    const files = [
      ...walkTsFiles(join(APPS, 'api', 'src')),
      ...walkTsFiles(join(APPS, 'cli', 'src')),
    ];
    const banned = ['encodeGlyph', 'checksum64', 'hopDelayMin'];
    const violations: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const name of banned) {
        if (source.includes(name)) {
          violations.push(`${relative(ROOT, file)} contains ${name}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('application uses glyph hop and delay helpers', () => {
    const files = walkTsFiles(join(PACKAGES, 'application', 'src'));
    const source = files.map((file) => readFileSync(file, 'utf8')).join('\n');
    expect(source).toContain('encodeGlyph');
    expect(source).toContain('checksum64');
    expect(source).toContain('hopDelayMin');
  });

  it('keeps TowerId prefix tow', () => {
    const source = readFileSync(join(ROOT, 'packages', 'core', 'src', 'ids.ts'), 'utf8');
    expect(source).toContain("TowerId: 'tow'");
  });

  it('allows workspace package imports', () => {
    const source = readFileSync(join(PACKAGES, 'application', 'src', 'app.ts'), 'utf8');
    expect(source.includes('@' + 'opticarm/')).toBe(true);
  });

  it('keeps CI verify contract intact', () => {
    const source = readFileSync(join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
    expect(source).toContain('name: CI');
    expect(source).toContain('npm ci');
    expect(source).toContain('npm run verify');
  });

  it('first-party source must avoid forbidden legacy words', () => {
    const files = [
      ...walkTsFiles(PACKAGES),
      ...walkTsFiles(APPS),
      ...walkTsFiles(join(ROOT, 'tests')),
    ];
    const words = [
      [100, 101, 110, 100, 114, 111],
      [104, 101, 108, 105, 111, 115, 116, 97, 116],
      [102, 117, 110, 105, 99, 117, 108, 97, 114],
      [99, 108, 101, 112, 115, 121, 100, 114, 97],
      [118, 111, 117, 115, 115, 111, 105, 114],
      [108, 105, 103, 104, 116, 104, 111, 117, 115, 101],
      [115, 109, 111, 107, 101, 104, 111, 117, 115, 101],
      [99, 104, 97, 109, 98, 101, 114],
      [112, 108, 97, 110, 116, 45, 108, 111, 116],
      [99, 97, 110, 97, 108, 32, 108, 111, 99, 107],
    ].map((codes) => String.fromCharCode(...codes));
    const patterns = words.map((word) => word.replaceAll(' ', '\\s+'));
    const banned = new RegExp(patterns.join('|'), 'i');
    const violations = files
      .filter((file) => banned.test(readFileSync(file, 'utf8')))
      .map((file) => relative(ROOT, file));
    expect(violations).toEqual([]);
  });

  it('first-party source must avoid reserved wording', () => {
    const files = [
      ...walkTsFiles(PACKAGES),
      ...walkTsFiles(APPS),
      ...walkTsFiles(join(ROOT, 'tests')),
    ];
    const reserved = String.fromCharCode(105, 110, 116, 101, 114, 110, 97, 108);
    const violations = files
      .filter((file) => new RegExp(reserved, 'i').test(readFileSync(file, 'utf8')))
      .map((file) => relative(ROOT, file));
    expect(violations).toEqual([]);
  });
});
