# Broadcastify integration

Added Dec 10, 2026. Status: application submitted, approval pending, no credentials.

## Status

- Program: Broadcastify Infrastructure Developer Program
- Application: submitted Dec 10, 2026, as reported by Miah
- Approval: pending
- Credentials: none in the repo, none in the browser, none in this document
- Live integration: not active

## What is implemented

- `broadcastify.js`: client adapter, no secrets. Normalization, redaction, classification labels, deduplication, synthetic fixtures, usage guard, and a proxy fetch that only runs in live mode with a configured TRACE server proxy.
- `server/broadcastify-adapter.js`: Node server adapter. Environment-only config, rate limiting, monthly usage ledger with a default limit of 0, normalization, redaction, and deduplication. The client consumption base URL comes from the developer portal after approval. It is not guessed here.
- Tests: `tests/broadcastify.test.js`.

## Endpoints, stated honestly

The public Broadcastify Calls Upload API is documented for ingest providers: `https://api.broadcastify.com/call-upload` (production) and `https://api.broadcastify.com/call-upload-dev` (development), with an API key and system id, for registering and uploading call audio. That API is for sending calls to Broadcastify. It is not used for consumption here.

Client consumption endpoints are gated by the Infrastructure Developer Program. The official client API contract is confirmed from the developer portal after approval. This adapter does not hardcode a guessed Broadcastify consumption URL. A third-party spec found in search mentions `POST https://www.broadcastify.com/calls/apis/live-calls` and `GET https://www.broadcastify.com/calls/apis/archivecall.php`. Those are unverified third-party claims, not official documentation, and this adapter does not rely on them.

## Data flow

```mermaid
flowchart TD
  B[Broadcastify Calls] --> P[TRACE server proxy, credential held server-side only]
  P --> N[Normalize: allowlist fields only]
  N --> R[Redact: drop unit ids, frequencies, raw notes, personal fields]
  R --> D[Deduplicate by provider call id]
  D --> U[Usage ledger: monthly limit, hard stop at limit]
  U --> C[Client: fixture, unavailable, live, or limit reached]
  C --> M[Map: low location confidence, geometry null unless provider supplies it]
```

## Privacy and safety rules

- Geometry is null unless the provider supplies it. TRACE never invents GPS for a call.
- Audio is played only from a provider-supplied `https` URL. No audio URL is constructed from a filename or id.
- Classification from a talkgroup label is a label, not a verified incident type.
- Summaries say preliminary dispatch information, not a verified incident.
- Fixture calls are labelled synthetic in the record and in the summary, have no audio, and are never presented as live data.
- The usage ledger defaults to a monthly limit of 0. Live fetching is blocked until an operator sets an explicit limit. No purchase, credit buy, or licensing acceptance is made by this code.

## After approval

1. Miah receives the developer key and client API details from Broadcastify.
2. Set `BROADCASTIFY_MODE=live`, `BROADCASTIFY_API_KEY`, `BROADCASTIFY_CLIENT_API_BASE`, and `BROADCASTIFY_MONTHLY_CREDIT_LIMIT` in the server environment only.
3. Point the client at the TRACE proxy, not at Broadcastify directly.
4. Test end to end in Flint and Genesee County first, with fixture mode kept for offline tests.
5. Record the approval, the confirmed endpoint, and the first live test in this document and in the changelog. Do not claim live data before that test passes.
