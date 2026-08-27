# Configuration

Environment keys use the `OA_` prefix.

| Key                      | Default                  | Notes                     |
| ------------------------ | ------------------------ | ------------------------- |
| `OA_LOG_LEVEL`           | `info`                   | pino level                |
| `OA_DB_FILE`             | `./data/opticarm.sqlite` | SQLite path or `:memory:` |
| `OA_DB_WAL`              | `true`                   | WAL for file databases    |
| `OA_DB_BUSY_TIMEOUT_MS`  | `5000`                   | lock wait                 |
| `OA_DB_MIGRATE_ON_START` | `true`                   | apply migrations          |
| `OA_HOST`                | `127.0.0.1`              | bind address              |
| `OA_PORT`                | `8803`                   | bind port                 |
| `OA_CORS_ORIGINS`        | `http://localhost:5173`  | comma list                |
| `OA_BODY_LIMIT_BYTES`    | `1048576`                | Fastify body cap          |
| `OA_CURSOR_SECRET`       | development secret       | at least 16 characters    |
| `OA_HASH_ITERATIONS`     | `60000`                  | tests use `1000`          |

See `.env.example` and `examples/sample-config.json`.
