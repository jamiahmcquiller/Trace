# Data integrations

| Source | Status | Gate |
|---|---|---|
| OpenMHz | Prototype adapter/proxy | Verify coverage, terms and runtime |
| Broadcastify | Application draft exists | Commercial approval and credentials |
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

Record provider, source identifier, timestamps, license, geographic coverage and verification state. Missing coverage must not be represented as zero incidents. No applications are confirmed submitted.