# Domain Model

A **tower** has a tenant-unique code, a name, a locality, and a chainage in kilometres from 0 through 5000. Chainage is also unique per tenant.

Each tower has one **arm** assembly: an upper indicator and a lower indicator, each an integer position from 0 through 7 inclusive.

A **signal** records those two positions and stores `encodeGlyph(upper, lower) = upper * 8 + lower` (0 through 63).

A **hop** is a directed pair `(fromTower, toTower)` with distance 1 through 500 km. The pair is unique. Delay minutes are `hopDelayMin(distanceKm) = trunc(distanceKm * 3 / 10) + 1`. Hops must increase chainage.

A **message** is an ordered list of glyph codes plus `checksum64(codes) = (sum of codes) % 64`. Status walks `drafted → dispatched → relayed → delivered`, or `drafted`/`dispatched → cancelled`.

A **fog hold** is open or cleared. One open hold per tower. An open hold on the origin, a hop tower, or a skipped intermediate tower blocks dispatch (`rule_violation`).
