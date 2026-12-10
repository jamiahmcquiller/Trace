# Changelog

## Dec 10, 2026: Regional coverage, Broadcastify adapter, saved areas

Added, in this commit:

- `coverage.js`: regional coverage registry and automatic feed switching. Flint is the limited pilot with a Washtenaw fallback, Washtenaw is available on OpenMHz mpscswc, Detroit is limited, Chicago and Las Vegas resolve independently as unavailable with no verified provider. Missing coverage is reported as missing, never as zero incidents.
- `broadcastify.js`: client Broadcastify adapter with no credentials. Normalization, redaction, deduplication, synthetic fixtures, and a usage guard with a default monthly limit of 0. Live mode requires a configured TRACE server proxy and approved credentials, which are pending.
- `server/broadcastify-adapter.js`: Node server adapter with environment-only config, rate limiting, and a monthly usage ledger. The client consumption base URL is operator-supplied from the developer portal after approval and is not guessed.
- `saved-areas.js`: saved areas and notification preferences stored in localStorage on the user's device, capped at 10 areas, radius 1 to 50 km. Notifications are in-app only. No push backend exists yet.
- `tests/coverage.test.js`, `tests/broadcastify.test.js`, `tests/saved-areas.test.js`, `tests/server-adapter.test.js`: Node tests, no dependencies, no network, no credentials. Run with `node --test tests/coverage.test.js tests/broadcastify.test.js tests/saved-areas.test.js tests/server-adapter.test.js`. Verified Dec 10, 2026 on the new modules only: 27 tests passed, 0 failed.
- `docs/coverage.md`, `docs/broadcastify.md`, `docs/saved-areas.md`: registry, adapter, and storage documentation with Mermaid diagrams.
- `docs/architecture.md` and `docs/integrations.md`: updated to include the coverage registry, Broadcastify adapter, and saved areas, and to record the Broadcastify application as submitted Dec 10, 2026, pending.
- `website/location-search.js`: location selection now reports the resolved coverage status when `TraceCoverage` is loaded, instead of only saying coverage is not verified.

Not done in this commit, stated plainly:

- `app.js` wiring: `coverage.js` is not yet loaded before `app.js`, and `selectSystemForLocation` in `app.js` is not yet delegated to `TraceCoverage.selectFeedForLocation`. That is the next wiring step.
- Live Broadcastify data: approval and credentials are pending. No live Broadcastify call is claimed.
- Persistent database, production authentication, and mobile apps: still outstanding.
- No test run is claimed in this changelog. The tests are included, and were verified on the new modules only: 27 passed, 0 failed, Dec 10, 2026. Live provider, browser map, and GitHub Pages checks are still open.

## Earlier

See the repository commit history. Latest commit before this change: d635b85, Dec 10, 2026, "Connect location search to TRACE public map."
