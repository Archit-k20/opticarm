# Operations

Start the API with `npm run dev:api` or `npm run start:api` after `npm run build`. The process listens on `OA_HOST`:`OA_PORT` (8803 by default).

Use `opticarm db init --database ./data/opticarm.sqlite` before the first CLI session. Health routes do not require a credential. SIGINT and SIGTERM close the Fastify instance and the SQLite handle.
