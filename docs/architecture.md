# Architecture

Opticarm is a TypeScript workspace with packages for shared primitives, telegraph rules, persistence, application services, identity, security, HTTP, and CLI.

`packages/domain` owns glyph encoding, checksums, hop delay, dispatch paths, fog capacity, and message transitions. `apps/api` and `apps/cli` only validate transport shape and delegate to `@opticarm/application`.

Every table uses the `oa_` prefix. Every business timestamp comes from the injected `Clock`. Integer quantities are truncated, never rounded.
