# Architecture decision log

## ADR-001: Preserve existing repository
Accepted direction: extend the existing TRACE prototype and public website; do not replace them.

## ADR-002: Location-first coverage
Accepted direction: use consent-based device location or manual selection; Flint is not a global default.

## ADR-003: Provenance-first incident processing
Proposed: require source attribution, confidence, freshness and privacy review before publication.

## ADR-004: Embedded documentation diagrams
Accepted: maintain Mermaid diagrams in version-controlled Markdown with software changes.

## ADR-005: Backend stack
Proposed: PostgreSQL/PostGIS with separate API and ingestion workers. Requires implementation and validation.

## ADR-006: Commercial rights
Open: clarify original group-project ownership and provider redistribution rights before commercial release.