# Hops

A hop is a directed link between two towers. Distance is 1 through 500 kilometres. Delay minutes are:

```
hopDelayMin(distanceKm) = trunc(distanceKm * 3 / 10) + 1
```

Worked example: 230 km yields `trunc(69) + 1 = 70`.

The pair `(fromTower, toTower)` is unique per tenant. The destination chainage must be greater than the origin chainage. Dispatch walks hops from the message origin until the destination; at least one hop is required.

The seeded Nord line is Lille (chainage 0) to Paris (chainage 230) with a single 230 km hop.
