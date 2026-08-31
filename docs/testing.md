# Testing

Vitest runs sequentially with a frozen clock at `2026-03-21T09:00:00.000Z` and `OA_HASH_ITERATIONS=1000`.

- Unit tests cover glyph math, hop delay, fog rules, and roles.
- HTTP tests inject Fastify without binding a port.
- CLI tests use a temporary file database so `db init`, `tenant create`, and later commands share state.

Run `npm test` or `npm run verify`.
