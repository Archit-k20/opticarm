# ADR 001: SQLite Local First

Opticarm uses SQLite through Kysely so a telegraph line can run on one machine with deterministic migrations, transactional audit records, and a file database the CLI can reopen across commands.
