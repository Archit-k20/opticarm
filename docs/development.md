# Development

Requires Node 24. Clone, then `npm ci`. Use `npm run format`, `npm run lint`, `npm run typecheck`, and `npm test`.

Workspace packages live under `apps/` and `packages/`. Domain rules stay out of HTTP and CLI. Do not add empty module bodies or explicit `any`.
