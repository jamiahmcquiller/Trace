# Proposed API and data model

Not an implemented API contract.

| Method | Route | Purpose |
|---|---|---|
| GET | /v1/coverage | Regional provider availability |
| GET | /v1/incidents | Bounded geographic and temporal search |
| GET | /v1/incidents/{id} | Redacted incident detail |
| GET | /v1/alerts | Official public alerts |
| POST | /v1/saved-areas | Authenticated saved area |
| DELETE | /v1/saved-areas/{id} | Remove owned area |

```mermaid
erDiagram
 PROVIDER ||--o{ INCIDENT : supplies
 INCIDENT ||--o{ INCIDENT_UPDATE : contains
 USER ||--o{ SAVED_AREA : owns
 PROVIDER ||--o{ COVERAGE : declares
```

Incident fields: id, provider_id, source_id, category, published_at, observed_at, approximate_geometry, location_confidence, verification_status, summary, source_url, updated_at. Use nullable geometry when unknown. Require pagination, bounded radius, UTC timestamps, validation and structured errors. Do not expose private raw transcripts.