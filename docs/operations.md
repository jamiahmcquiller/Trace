# Deployment and operations

Current static prototype: serve repository root using python -m http.server 8080; public website under /website/. Browser geolocation requires a secure context or localhost. Vercel configuration and optional Cloudflare Worker exist; deployed status is unverified.

Target: separate web, API, ingestion worker and database deployments. Keep provider credentials server-side. Establish staging, backups, restore drills, health checks, monitoring and rollback before launch.

```mermaid
flowchart LR
 G[GitHub] --> T[CI tests]
 T --> S[Staging]
 S --> R{Release gates passed?}
 R -->|Yes| P[Production]
 R -->|No| F[Fix and retest]
 P --> M[Monitoring]
 M --> B[Rollback if needed]
```

Provider outage: mark feed stale, preserve last successful refresh, suppress unsupported alerts, retry with backoff. Security incident: revoke affected credentials, contain access, preserve logs, assess notification obligations.