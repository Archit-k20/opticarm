# Database

Tables are prefixed `oa_`. The migrator records applied names in `oa_migrations`.

- `oa_tenants`, `oa_users`, `oa_credentials`
- `oa_towers` unique `(tenant_id, code)` and `(tenant_id, chainage_km)`
- `oa_arms` unique `(tenant_id, tower_id)`
- `oa_signals`
- `oa_hops` unique `(tenant_id, from_tower_id, to_tower_id)`
- `oa_messages` stores `glyphs_json` and integer checksum
- `oa_fog_holds`
- `oa_audit`

Foreign keys are forced on. File databases use WAL. Glyphs, delays, and chainage are integers.
