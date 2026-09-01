#!/usr/bin/env node
/** Opticarm repository audit. */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const FULL = process.argv.includes('--full');
type Finding = { level: 'info' | 'warn' | 'fail'; message: string };
const findings: Finding[] = [];
let exitCode = 0;
function fail(message: string): void {
  findings.push({ level: 'fail', message });
  exitCode = 1;
}
function warn(message: string): void {
  findings.push({ level: 'warn', message });
}
function info(message: string): void {
  findings.push({ level: 'info', message });
}
function isExcludedDir(name: string): boolean {
  return (
    name === 'node_modules' ||
    name === 'dist' ||
    name === 'coverage' ||
    name === '.git' ||
    name === '.vitest' ||
    name === 'build'
  );
}
function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.github') continue;
    if (entry.isDirectory()) {
      if (isExcludedDir(entry.name)) continue;
      walk(join(dir, entry.name), out);
    } else out.push(join(dir, entry.name));
  }
  return out;
}
function underSrc(rel: string): boolean {
  const n = rel.split(sep).join('/');
  return /^apps\/[^/]+\/src\//.test(n) || /^packages\/[^/]+\/src\//.test(n);
}
function isProductionTs(rel: string): boolean {
  return (
    underSrc(rel) &&
    rel.endsWith('.ts') &&
    !rel.endsWith('.test.ts') &&
    !rel.includes(`${sep}test-support${sep}`)
  );
}
function stripCommentsAndBlanks(source: string): string[] {
  const lines = source.split(/\r?\n/);
  const logical: string[] = [];
  let inBlock = false;
  for (const line of lines) {
    let s = line;
    if (inBlock) {
      const end = s.indexOf('*/');
      if (end === -1) continue;
      s = s.slice(end + 2);
      inBlock = false;
    }
    let out = '';
    for (let i = 0; i < s.length; i += 1) {
      if (s[i] === '/' && s[i + 1] === '*') {
        const end = s.indexOf('*/', i + 2);
        if (end === -1) {
          inBlock = true;
          break;
        }
        i = end + 1;
        continue;
      }
      if (s[i] === '/' && s[i + 1] === '/') break;
      out += s[i];
    }
    if (out.trim().length > 0) logical.push(out);
  }
  return logical;
}
function countItTest(source: string): number {
  return source.match(/\b(?:it|test)\s*\(/g)?.length ?? 0;
}
function hasStubHeuristic(source: string): boolean {
  if (/\b(?:TODO|FIXME|XXX|NotImplemented)\b/.test(source)) return true;
  if (/throw new Error\(\s*['"`]Not (?:implemented|Implemented)/.test(source)) return true;
  if (/=>\s*\{\s*\}/.test(source)) return true;
  return false;
}
function hasExplicitAny(source: string): boolean {
  return /:\s*any\b/.test(source);
}
function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}
function checkDepPins(deps: Record<string, string> | undefined, label: string): void {
  if (!deps) return;
  for (const [name, version] of Object.entries(deps))
    if (/[~^><*=]|^\*|latest|\bx\b/i.test(version))
      fail(`${label}: ${name} is not exact-pinned (${version})`);
}
function git(args: string[]): string {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return '';
  }
}
function runNpmScript(script: string): { ok: boolean; output: string } {
  const result = spawnSync('npm', ['run', script], {
    cwd: ROOT,
    encoding: 'utf8',
    env: process.env,
  });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  return { ok: result.status === 0, output };
}
function auditDockerfile(): void {
  const dockerfilePath = join(ROOT, 'environment', 'Dockerfile');
  if (!existsSync(dockerfilePath)) {
    fail('environment/Dockerfile missing');
    return;
  }
  const df = readFileSync(dockerfilePath, 'utf8');
  const dfLines = df.split(/\r?\n/);
  const bytes = Buffer.byteLength(df, 'utf8');
  const fromCount = (df.match(/^\s*FROM\b/gim) ?? []).length;
  const runCount = (df.match(/^\s*RUN\b/gim) ?? []).length;
  info(`Dockerfile FROM count: ${fromCount}`);
  info(`Dockerfile line count: ${dfLines.length}`);
  info(`Dockerfile byte size: ${bytes}`);
  info(`Dockerfile RUN count: ${runCount}`);
  if (fromCount !== 1) fail(`Dockerfile must have exactly one FROM (got ${fromCount})`);
  if (!/^\s*FROM\s+node:24-bookworm-slim\b/m.test(df))
    fail('Dockerfile FROM must be node:24-bookworm-slim');
  if (!/^\s*WORKDIR\s+\/app\b/m.test(df)) fail('Dockerfile must set WORKDIR /app');
  if (!/npm\s+ci\b/.test(df)) fail('Dockerfile must run npm ci');
  if (!/--no-install-recommends/.test(df))
    fail('Dockerfile apt-get install must use --no-install-recommends');
  for (const pkg of ['python3', 'make', 'g++', 'ca-certificates'])
    if (!df.includes(pkg)) fail(`Dockerfile must install ${pkg}`);
  if (!/rm\s+-rf\s+\/var\/lib\/apt\/lists\/\*/.test(df))
    fail('Dockerfile must purge /var/lib/apt/lists/*');
  if (!/^\s*CMD\s+\["node",\s*"--version"\]/m.test(df))
    fail('Dockerfile CMD must be ["node", "--version"]');
  if (bytes >= 20 * 1024) fail(`Dockerfile must be <20KB (got ${bytes})`);
  if (dfLines.length >= 200) fail(`Dockerfile must be <200 lines (got ${dfLines.length})`);
  if (/^\s*COPY\b/im.test(df)) fail('Dockerfile must not COPY repository content');
  if (/curl\s*\|\s*sh|wget\s*\|\s*sh/i.test(df)) fail('Dockerfile must not pipe curl/wget to sh');
  if (/^\s*ADD\s+https?:\/\//im.test(df)) fail('Dockerfile must not ADD remote URLs');
  if (/git\s+clone/i.test(df)) fail('Dockerfile must not git clone');
  if (/\|\|\s*true/.test(df)) fail('Dockerfile must not use || true');
}
const REQUIRED_PATHS = [
  'README.md',
  '.env.example',
  '.nvmrc',
  'docs/architecture.md',
  'docs/domain-model.md',
  'docs/api.md',
  'docs/cli.md',
  'docs/configuration.md',
  'docs/database.md',
  'docs/testing.md',
  'docs/operations.md',
  'docs/security.md',
  'docs/development.md',
  'docs/glyphs.md',
  'docs/hops.md',
  'docs/fog.md',
  'docs/adr/001-sqlite-local-first.md',
  'docs/adr/002-glyph-encoding.md',
  'docs/adr/003-integer-quantities.md',
  'docs/adr/004-injected-clock.md',
  'docs/adr/005-workspace-boundaries.md',
  'examples/sample-config.json',
  'examples/lille-paris-line.md',
  'tools/repo-audit.ts',
  '.github/workflows/ci.yml',
  'environment/Dockerfile',
];
function main(): void {
  info(`Opticarm repo audit (root=${ROOT}${FULL ? ', full' : ''})`);
  const allFiles = walk(ROOT);
  const rel = (p: string) => relative(ROOT, p);
  const productionTs = allFiles.filter((p) => isProductionTs(rel(p)));
  const testFiles = allFiles.filter((p) => {
    const r = rel(p);
    return r.endsWith('.test.ts') || (r.startsWith(`tests${sep}`) && r.endsWith('.ts'));
  });
  let physical = 0;
  let logical = 0;
  const oversized: string[] = [];
  const stubby: string[] = [];
  const anyTyped: string[] = [];
  for (const file of productionTs) {
    const src = readFileSync(file, 'utf8');
    const lines = src.split(/\r?\n/);
    physical += lines.length;
    logical += stripCommentsAndBlanks(src).length;
    if (lines.length > 500) oversized.push(`${rel(file)} (${lines.length})`);
    if (hasStubHeuristic(src)) stubby.push(rel(file));
    if (hasExplicitAny(src)) anyTyped.push(rel(file));
  }
  let collectedTests = 0;
  for (const file of testFiles) collectedTests += countItTest(readFileSync(file, 'utf8'));
  info(`Production TS files: ${productionTs.length}`);
  info(`Production physical lines: ${physical}`);
  info(`Production logical lines (excl. comments/blanks): ${logical}`);
  info(`Test files: ${testFiles.length}`);
  info(`Collected tests (it(|test(): ${collectedTests}`);
  if (productionTs.length < 80 || productionTs.length > 90)
    fail(`Expected 80-90 production TS files (got ${productionTs.length})`);
  if (collectedTests < 60) fail(`Expected at least 60 named tests (got ${collectedTests})`);
  if (oversized.length > 0) {
    fail(`Files over 500 lines (${oversized.length}):`);
    for (const o of oversized) fail(`  ${o}`);
  } else info('No production files over 500 lines');
  if (stubby.length > 0) {
    fail(`TODO/FIXME/XXX/NotImplemented/empty-body heuristics (${stubby.length}):`);
    for (const s of stubby.slice(0, 50)) fail(`  ${s}`);
  } else info('No TODO/FIXME/XXX/NotImplemented/empty-body heuristics in production');
  if (anyTyped.length > 0) {
    fail(`Explicit ": any" annotations in production (${anyTyped.length}):`);
    for (const a of anyTyped.slice(0, 50)) fail(`  ${a}`);
  } else info('No explicit ": any" annotations in production');
  const pkgJsonFiles = allFiles.filter((p) => {
    const r = rel(p).split(sep).join('/');
    return (
      r === 'package.json' ||
      /^apps\/[^/]+\/package\.json$/.test(r) ||
      /^packages\/[^/]+\/package\.json$/.test(r)
    );
  });
  for (const pkgPath of pkgJsonFiles) {
    const pkg = readJson(pkgPath) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      optionalDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    const label = rel(pkgPath);
    checkDepPins(pkg.dependencies, `${label} dependencies`);
    checkDepPins(pkg.devDependencies, `${label} devDependencies`);
    checkDepPins(pkg.optionalDependencies, `${label} optionalDependencies`);
    checkDepPins(pkg.peerDependencies, `${label} peerDependencies`);
  }
  if (!existsSync(join(ROOT, 'package-lock.json')))
    fail('package-lock.json missing (required for npm ci / Docker)');
  else info('package-lock.json present');
  auditDockerfile();
  for (const p of REQUIRED_PATHS)
    if (!existsSync(join(ROOT, p))) fail(`Missing required path: ${p}`);
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']) || '(unknown)';
  const commitCountRaw = git(['rev-list', '--count', 'HEAD']);
  const commitCount = Number.parseInt(commitCountRaw || '0', 10) || 0;
  info(`Git branch: ${branch}`);
  info(`Git commit count: ${commitCount}`);
  if (FULL) {
    const gates = [
      { name: 'format', script: 'format:check' },
      { name: 'lint', script: 'lint' },
      { name: 'typecheck', script: 'typecheck' },
      { name: 'test', script: 'test' },
      { name: 'coverage', script: 'test:coverage' },
    ];
    for (const gate of gates) {
      info(`Running ${gate.script}...`);
      const { ok, output } = runNpmScript(gate.script);
      if (ok) info(`${gate.name}: ok`);
      else {
        fail(`${gate.name}: failed`);
        const tail = output.trim().split('\n').slice(-30).join('\n');
        if (tail) warn(tail);
      }
    }
  }
  console.log('');
  console.log('=== Opticarm repo audit ===');
  for (const f of findings) console.log(`[${f.level.toUpperCase().padEnd(4)}] ${f.message}`);
  console.log('');
  console.log(exitCode === 0 ? 'Audit result: PASS' : 'Audit result: FAIL (see findings above)');
  process.exit(exitCode);
}
main();
