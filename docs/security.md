# Security and privacy

Proposed controls: least privilege, server-side credentials, encrypted transport and storage, retention limits, audit trails, rate limits, dependency scanning, secure sessions, and explicit location consent. Do not retain precise user location by default. Avoid publishing victim identities, private addresses or sensitive tactical details.

```mermaid
flowchart LR
 U[Untrusted client] --> B[Public API boundary]
 B --> A[Authorization]
 A --> D[(Restricted data)]
 P[External provider] --> V[Untrusted input validation]
 V --> R[Redaction]
 R --> D
```

Threats: forged reports, malicious provider payloads, account takeover, stalking, location leakage, denial of service and prompt injection in transcripts. Treat AI outputs as untrusted; require provenance and uncertainty labels. Controls are requirements, not verified implementation.