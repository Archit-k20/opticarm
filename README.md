# Opticarm

Opticarm is a local-first Fastify API and Commander CLI for a Chappe-style optical telegraph. It tracks semaphore towers, eight-position arms, encoded glyphs, hops, messages, and fog holds on SQLite.

The service uses `OA_` environment keys, `oa_` tables, bearer API keys of the form `oa_<prefix>_<secret>`, and tenant scoping. The HTTP listener defaults to port 8803.

## Core Workflow

1. Bootstrap a tenant and admin credential.
2. Create towers with unique codes and unique chainage kilometres.
3. Register a hop between towers; delay is `trunc(distanceKm * 3 / 10) + 1` minutes.
4. Set upper and lower arm positions (0..7) or record a signal glyph `upper * 8 + lower`.
5. Draft a message as an ordered list of glyph codes plus checksum `(sum of codes) % 64`.
6. Dispatch along increasing chainage, then relay and deliver, unless fog holds the line.

Seed time in tests is `2026-03-21T09:00:00.000Z` with Lille at chainage 0, Paris at 230, and a 230 km hop (70 minutes). No message and no fog hold are seeded.
