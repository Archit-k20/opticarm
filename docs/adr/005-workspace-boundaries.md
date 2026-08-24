# ADR 005: Workspace Boundaries

Domain modules hold glyph math, hop delay, fog rules, and state machines. Application services coordinate transactions and permissions. HTTP and CLI parse requests and delegate to the facade. Adapters must not reimplement `encodeGlyph`, `checksum64`, or `hopDelayMin`.
