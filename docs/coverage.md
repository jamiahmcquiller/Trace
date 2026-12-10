# Regional coverage and automatic feed switching

Added Dec 10, 2026. Implementation is `coverage.js`. Tests are in `tests/coverage.test.js`.

## Registry

| Region | Status | Live provider | Broadcastify |
|---|---|---|---|
| Flint, Michigan (Genesee County) | limited, pilot | None local. Fallback: OpenMHz mpscswc (Washtenaw) | Application submitted Dec 10, 2026, pending, ctid 1251 |
| Ann Arbor / Washtenaw County | available | OpenMHz mpscswc | Not applied |
| Detroit, Michigan | limited | None local. Fallback: OpenMHz mpscswc | Not applied, no county id recorded |
| Houghton County, Michigan | limited | OpenMHz hocops, listed, live verification not recorded | Not applied |
| Chicago, Illinois | unavailable | None recorded | Not applied |
| Las Vegas, Nevada (Clark County) | unavailable | None recorded | Not applied |

Flint is the pilot region, not the default. Las Vegas, Chicago, Detroit, and Flint resolve independently from their own centers.

## How resolution works

```mermaid
flowchart TD
  L[Location: consent geolocation, city search, or ZIP search] --> R[resolveCoverage: nearest registered region, distance, inside radius]
  R --> S{Status}
  S -->|available| A[OpenMHz system for that region]
  S -->|limited, local system| B[OpenMHz system, labelled limited]
  S -->|limited, fallback only| C[OpenMHz fallback, labelled as fallback, not local]
  S -->|unavailable| D[No live feed, sample data only, honest message]
  A --> P[Poll that system only]
  B --> P
  C --> P
  D --> N[No polling, no fabricated pins]
```

`resolveCoverage(lat, lng)` returns the nearest region, distance in km, whether the point is inside the region radius, the status, and a user-facing message. `selectFeedForLocation(lat, lng)` returns the provider to poll, the system short name, whether it is a fallback, and the reason. Broadcastify is never selected live while approval is pending.

## Rules

- Missing coverage is reported as missing coverage, never as zero incidents.
- A fallback system is labelled as a fallback, never as a local feed.
- OpenMHz call locations are approximate. Radio traffic rarely includes precise GPS, so a call is placed at its system area with low confidence, not at a fabricated incident coordinate.
- Invalid coordinates resolve as `unknown`, not as a region.

## Wiring

`app.js` still contains its own `selectSystemForLocation`. The next wiring step is to load `coverage.js` before `app.js` and delegate that function to `TraceCoverage.selectFeedForLocation`, with the existing logic kept only as a fallback if the module fails to load. That step is not claimed as done here.
