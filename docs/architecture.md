# System architecture

## Current repository architecture (source observed, runtime unverified)

```mermaid
flowchart LR
  U[Browser] --> W[Public marketing website]
  W --> M[Leaflet and map tiles, area only]
  U --> D[Development prototype at dev/index.html]
  D --> P[Optional Cloudflare proxy]
  P --> O[OpenMHz]
```

The marketing website showcases the app and does not provide the operational interface. The development prototype uses mock authentication and simulated reporting, is marked DEV ONLY, and is not linked from the marketing site. Neither constitutes a verified production incident service.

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

## Target architecture: mobile-first (locked Dec 10, 2026)

See `docs/product-direction.md`. The product is mobile-first, inspired by Citizen, with the marketing website separate from the app.

```mermaid
flowchart LR
  W[Marketing website, public repo] --> S1[App Store and Google Play]
  M[Mobile app, iOS and Android, private repo] --> G[API gateway, private backend repo]
  G --> A[Authentication and authorization]
  G --> Q[Regional incident query]
  P[Authorized providers] --> I[Ingestion workers]
  I --> V[Validation and provenance]
  V --> R[Privacy redaction and location generalization]
  R --> D[(PostgreSQL and PostGIS)]
  Q --> D
  D --> N[Notification worker]
  N --> M
  AD[Internal admin console] --> G
```

The split into trace-website (public), trace-mobile (private), and trace-backend (private) is planned, not done. The current single public repository still holds the marketing site, the development prototype, and the shared modules.

## Target backend (proposed)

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
