# ADR 003: Integer Quantities

Chainage, distance, arm positions, glyph codes, checksums, and hop delay are integers. Delay uses truncation (`trunc(distanceKm * 3 / 10) + 1`) so HTTP, CLI, and database assertions agree exactly.
