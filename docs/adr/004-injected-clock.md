# ADR 004: Injected Clock

Every timestamp uses an injected clock. Tests freeze time at `2026-03-21T09:00:00.000Z`, making audit order and message transitions deterministic.
