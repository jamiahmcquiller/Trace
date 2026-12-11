# Changelog

## Dec 10, 2026: Coverage wiring in the development prototype

- `app.js`: `selectSystemForLocation` now delegates to `TraceCoverage.selectFeedForLocation` when `coverage.js` is loaded, with the built-in selection kept as fallback. Flint and Detroit resolve to the Washtenaw fallback, Washtenaw to its own system, and Chicago and Las Vegas to no verified feed.
- `app.js`: `loadOpenMHzCalls` returns early with "No verified live feed for this area. Sample data only." when there is no verified feed, instead of polling with an empty system id.
- `dev/index.html`: loads `coverage.js` before `app.js`.
- `tests/wiring.test.js`: runs the real `app.js` and `coverage.js` in a vm with DOM stubs. Verified Dec 10, 2026: 6 tests passed, 0 failed, including the no-fetch guard for Chicago.
- No live browser verification of the dev prototype is claimed. The marketing site is unchanged by this commit.

## Dec 10, 2026: Mobile-first direction, Citizen-inspired marketing site

Locked by Miah Dec 10, 2026. TRACE is mobile-first, not a publicly accessible web application.

Added, in this commit:

- `index.html`: new Citizen-inspired marketing landing page at the site root. Hero "Know what's happening around you.", app preview, features, coverage table, waitlist, and FAQ. No operational app, no store links. App Store and Google Play are shown as Coming soon.
- `website/index.html`: reworked marketing page to match. Coverage explorer map is area only, with no live incidents. "Open app" link removed. Waitlist added.
- `website/product.html`: reworked product page to match. App-only features, Coming soon badges, waitlist, and updated FAQ, including "Is there a TRACE web app? No."
- `dev/index.html`: the earlier browser prototype, preserved unchanged in function, moved from the site root. Paths adjusted to `../app.js`, `../logo.jpg`, and `../logo.svg`. Marked DEV ONLY, with `noindex, nofollow`, and not linked from any marketing page.
- `docs/product-direction.md`: locked direction, Citizen inspiration, website versus app table, planned split into trace-website (public), trace-mobile (private), and trace-backend (private), preservation plan, store readiness, and the CryptKey comparison.
- `README.md`: rewritten for the mobile-first direction, with the marketing site, the unpublished mobile app, and the development prototype clearly separated.
- `docs/architecture.md`: target architecture updated to mobile-first, with the planned repository split.
- Waitlist: a form on the marketing pages that saves an email in localStorage on the device only, and says so plainly. No backend, no account, and no email is sent yet.

Not done in this commit, stated plainly:

- The old root prototype page is replaced in this commit by the marketing page. Its content is preserved, with paths adjusted, at `dev/index.html`, and `app.js` remains at the repository root for that dev page to load.
- The repository split is planned, not done. No trace-website, trace-mobile, or trace-backend repository was created here.
- The mobile app is not published, and no store links, developer accounts, backend, or push service were created here.
- No live browser verification of the new marketing pages is claimed in this changelog.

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
- The tests were verified on the new modules only: 27 passed, 0 failed, Dec 10, 2026. Live provider, browser map, and GitHub Pages checks are still open.

## Earlier

See the repository commit history. Latest commit before the Dec 10 coverage change: d635b85, Dec 10, 2026, "Connect location search to TRACE public map."
