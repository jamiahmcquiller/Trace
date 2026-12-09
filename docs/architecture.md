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