# System architecture

## Current repository architecture (source observed, runtime unverified)

```mermaid
flowchart LR
  U[Browser] --> W[Public website]
  U --> A[Prototype application]
  W --> M[Leaflet and map tiles]
  A --> P[Optional Cloudflare proxy]
  P --> O[OpenMHz]
```

The prototype uses mock authentication and simulated reporting. The public website has consent-based geolocation. Neither constitutes a verified production incident service.

## Added Dec 10, 2026: coverage, Broadcastify adapter, saved areas

```mermaid
flowchart LR
  L[Location: consent, city, or ZIP] --> C[coverage.js: regional registry]
  C --> F[Feed selection: OpenMHz, fallback, or none]
  F --> O[OpenMHz via Cloudflare proxy]
  F --> B[Broadcastify adapter: fixture or unavailable, live pending approval]
  B --> N[Normalize, redact, dedupe]
  N --> I[Incident list and map, low location confidence]
  S[saved-areas.js: localStorage on device] --> I
  S --> A2[In-app notification preferences only]
```

`coverage.js` resolves Flint, Washtenaw, Detroit, Houghton, Chicago, and Las Vegas independently. Flint is the pilot, not the default. `broadcastify.js` is the client adapter and `server/broadcastify-adapter.js` is the server adapter; both run in fixture or unavailable mode until Broadcastify approval and credentials arrive. `saved-areas.js` stores up to 10 areas in localStorage. There is still no persistent database, production authentication, or push backend. See `docs/coverage.md`, `docs/broadcastify.md`, and `docs/saved-areas.md`.

## Target architecture (proposed)

```mermaid
flowchart LR
  C[Web and mobile clients] --> G[API gateway]
  G --> A[Authentication and authorization]
  G --> Q[Regional incident query]
  S[Authorized providers] --> I[Ingestion workers]
  I --> V[Validation and provenance]
  V --> R[Privacy redaction and location generalization]
  R --> D[(PostgreSQL and PostGIS)]
  Q --> D
  D --> N[Notification worker]
  N --> C
```

Use regional coverage discovery, explicit freshness and source status, and asynchronous processing. Never invent incident coordinates. Do not expose sensitive tactical activity or victim identifiers. Backend stack is proposed, not deployed.
