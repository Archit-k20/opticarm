# Security

API keys are `oa_<prefix>_<secret>`. Secrets are hashed with scrypt. Iteration count comes from `OA_HASH_ITERATIONS` (60000 in production, 1000 in tests).

Roles:

- `admin` all permissions
- `director` writes towers, hops, messages, and fog
- `stationnaire` writes arms and signals
- `inspector` reads plus fog write
- `readonly` reads

Bearer tokens plus `X-Tenant-Id` scope every authenticated route. Pino redacts authorization headers.
