# Trace

TRACE is a mobile-first public safety awareness app. It shows nearby incidents on a map, with dispatch intelligence and notifications, in your pocket.

Live site (marketing only): https://jamiahmcquiller.github.io/Trace/

## What this is

- **Marketing website:** the GitHub Pages site in this repo, `index.html` and `website/`. It showcases the app, with coverage information and a waitlist. There is no public web application.
- **Mobile app:** iOS and Android, distributed through the App Store and Google Play. Not published yet. The Expo React Native app exists as a local scaffold and is not in GitHub yet. See `docs/product-direction.md`.
- **Development prototype:** the earlier browser app is preserved at `dev/index.html`, marked DEV ONLY, for development and testing. It is not linked from the marketing site. Sign-in is simulated, reporting is local only, and incidents are bundled samples unless a live source is connected.

## Who it is for

Residents, families, travelers, and students who want a quick, map-based view of public safety incidents near them, starting with Flint and Genesee County as the pilot.

## What it does (in the app)

- Interactive incident map with severity-colored markers, centered on your location when you allow it
- Recent incidents list with times and sources
- Filters by incident type, category, date, and distance
- Incident details, with dispatch audio when an authorized provider supplies it
- Saved places, family safety circles, and push notifications for chosen areas
- Coverage that resolves independently for each region, with Flint as the pilot, not the default

## Prototype limits, stated plainly

- This is a prototype, not a live police feed.
- The incidents shown are bundled sample data unless a live source is connected.
- Reporting in the prototype is a local simulation. It does not send a report to police.
- Live scanner data is limited. Many Genesee County and Detroit-area police talkgroups are encrypted, OpenMHz coverage near Flint is sparse, and direct browser calls to OpenMHz are blocked by CORS. A Cloudflare Worker proxy is included in `cloudflare-worker.js`.
- Broadcastify Calls: application submitted Dec 10, 2026, approval and credentials pending. See `docs/broadcastify.md`.
- Locations from scanner traffic are approximate.

## Product direction

See `docs/product-direction.md` for the locked Dec 10, 2026 direction: mobile-first, Citizen-inspired marketing, website versus app, and the planned split into trace-website (public), trace-mobile (private), and trace-backend (private).

## Docs

- `docs/architecture.md` — system and target architecture
- `docs/coverage.md` — regional coverage registry
- `docs/broadcastify.md` — Broadcastify adapter and status
- `docs/api.md` — proposed API and data model
- `docs/security.md` — security and privacy
- `docs/testing.md` — testing and release gates
- `CHANGELOG.md` — what changed, and what is still open

## Built by

Jamiah McQuiller, with the CSC-510 group: Emily Grey, Xzander Smith, and Michael Kelbert.

- GitHub: https://github.com/jamiahmcquiller
- Portfolio: https://jamiahmcquiller.github.io/

## License and credits

Prototype for educational and course use. Map tiles copyright OpenStreetMap contributors.
