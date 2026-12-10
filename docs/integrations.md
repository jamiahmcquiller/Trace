# Data integrations

| Source | Status | Gate |
|---|---|---|
| OpenMHz | Prototype adapter/proxy | Verify coverage, terms and runtime |
| Broadcastify | Application submitted Dec 10, 2026, approval pending, no credentials | Commercial approval and credentials |
| CentralSquare CrimeMapping | Candidate | Authorized feed and redistribution permission |
| NWS | Candidate | Verify API contract and attribution |
| FEMA IPAWS | Candidate | Verify access requirements |

```mermaid
flowchart TD
  A[Provider] --> B[Fetch with rate limits]
  B --> C[Validate schema and rights]
  C --> D{Publishable?}
  D -->|No| E[Quarantine or discard]
  D -->|Yes| F[Normalize and redact]
  F --> G[Deduplicate]
  G --> H[Store with provenance]
```

Record provider, source identifier, timestamps, license, geographic coverage and verification state. Missing coverage must not be represented as zero incidents.

## Broadcastify, Dec 10, 2026

Miah reported submitting the Broadcastify Infrastructure Developer Program application Dec 10, 2026. Approval and credentials are pending. The adapter in `broadcastify.js` and `server/broadcastify-adapter.js` runs in fixture mode or reports unavailable until then. Live consumption endpoints are confirmed from the developer portal after approval and are not guessed in code. See `docs/broadcastify.md`.

## Regional coverage, Dec 10, 2026

`coverage.js` is the regional registry. Flint is the limited pilot with a Washtenaw fallback, Washtenaw is available on OpenMHz mpscswc, Detroit is limited, Chicago and Las Vegas are unavailable with no verified provider. See `docs/coverage.md`.
