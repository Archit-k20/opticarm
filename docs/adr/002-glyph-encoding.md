# ADR 002: Glyph Encoding

Arm positions are integers 0..7. The product encodes a glyph as `upper * 8 + lower` so HTTP, CLI, and SQLite store the same 0..63 code. Decode uses truncation and remainder. Checksums reduce the sum of codes modulo 64. These helpers live in domain modules and are called from application services, not from the HTTP or CLI adapters.
