import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));

function workspaceAliases(): Record<string, string> {
  const aliases: Record<string, string> = {
    '@opticarm/test-support': path.join(root, 'packages/test-support/src/index.ts'),
    '@opticarm/cli/program': path.join(root, 'apps/cli/src/program.ts'),
    '@opticarm/cli/output': path.join(root, 'apps/cli/src/output.ts'),
  };

  for (const dir of ['packages', 'apps']) {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) continue;
    for (const name of fs.readdirSync(base)) {
      const pkgJsonPath = path.join(base, name, 'package.json');
      if (!fs.existsSync(pkgJsonPath)) continue;
      const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8')) as { name?: string };
      if (typeof pkg.name !== 'string' || !pkg.name.startsWith('@opticarm/')) continue;

      const exportEntry = path.join(base, name, 'src', 'export.ts');
      const srcIndex = path.join(base, name, 'src', 'index.ts');
      if (fs.existsSync(exportEntry)) {
        aliases[pkg.name] = exportEntry;
      } else if (fs.existsSync(srcIndex)) {
        aliases[pkg.name] = srcIndex;
      }
    }
  }

  return aliases;
}

export default defineConfig({
  resolve: {
    alias: workspaceAliases(),
  },
  test: {
    globals: false,
    environment: 'node',
    include: ['tests/**/*.test.ts', 'packages/*/src/**/*.test.ts', 'apps/*/src/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    testTimeout: 30000,
    hookTimeout: 30000,
    pool: 'forks',
    fileParallelism: false,
    sequence: { concurrent: false },
    isolate: true,
    env: {
      OA_HASH_ITERATIONS: '1000',
      OA_LOG_LEVEL: 'silent',
      OA_CURSOR_SECRET: 'opticarm-test-cursor-secret',
    },
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov', 'text-summary'],
      include: ['packages/*/src/**/*.ts', 'apps/*/src/**/*.ts'],
      exclude: [
        '**/*.test.ts',
        '**/dist/**',
        '**/index.ts',
        'apps/*/src/index.ts',
        'packages/test-support/**',
        'tools/**',
        'packages/persistence/src/migrations/**',
        'packages/persistence/src/schema.ts',
        'packages/application/src/context.ts',
        'packages/core/src/config-types.ts',
        'apps/*/src/export.ts',
        'apps/cli/src/commands/serve.ts',
        '**/*.d.ts',
      ],
      thresholds: {
        lines: 70,
        branches: 60,
        functions: 60,
        statements: 70,
      },
    },
  },
});
