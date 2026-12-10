# TRACE product direction

Locked Dec 10, 2026, by Miah. This document is the source of truth for the product split. It supersedes earlier direction that treated the browser prototype as the public product.

## Mobile-first

TRACE is a mobile-first product, not a publicly accessible web application.

- The actual application is distributed through the Apple App Store and Google Play Store.
- The GitHub Pages website is the official marketing website. It showcases the application without providing direct access to its operational interface.
- Until the mobile applications are published, the marketing website displays **Coming soon** or **Join the waitlist** instead of nonfunctional app store links.
- There is no public web application. There is no public web administration console. Internal administrators use a separate, private console only.

## Inspiration

Citizen is the primary website inspiration, rather than CrimeRadar. Citizen's mobile-first safety experience is the model: a clear hero, app download as the primary call to action, nearby incidents, dispatch intelligence, and instant awareness, for consumers and families.

Inspiration is direction only. No Citizen branding, text, code, or screenshots are used. TRACE keeps its own identity: Graphite #20262E, Electric Lime #B7E445, Cloud White #F4F6F8, Slate Gray #687586, Signal Amber #F0A23A, and the slogan Stay aware. Stay informed.

## Website versus application

| Capability | TRACE website | TRACE mobile app |
|---|---|---|
| Product information | yes |  |
| Feature demonstrations | yes |  |
| Coverage information | yes | yes |
| Pricing | yes | yes |
| App downloads | yes |  |
| Live incident map |  | yes |
| Scanner audio |  | yes |
| Dispatch intelligence |  | yes |
| Incident feed |  | yes |
| Location tracking |  | yes |
| Push notifications |  | yes |
| Saved locations |  | yes |
| Family safety |  | yes |
| User accounts |  | yes |
| Privacy and support | yes | yes |

## Repository structure

Separate the marketing website from the application source code.

| Repository | Visibility | Purpose |
|---|---|---|
| trace-website | Public, GitHub Pages | Official marketing website |
| trace-mobile | Private | iOS and Android application |
| trace-backend | Private | API, authentication, Broadcastify integration, incident processing, notifications |

Status Dec 10, 2026: this split is planned, not done. The current single public repository `jamiahmcquiller/Trace` still holds the marketing site, the development prototype, and the shared modules. Creating the private repositories and moving code into them needs Miah's go-ahead for each move, because it changes who can see the code and where the live site points.

## Preserving existing work

Do not discard the current web application. Its reusable functionality migrates into the mobile application, and its browser interface remains available privately for development and testing.

- The browser prototype now lives at `dev/index.html` in this repo, marked DEV ONLY, with `noindex, nofollow`, and is not linked from any marketing page.
- Shared modules already built in this repo migrate as-is where they fit: `coverage.js` (regional registry), `broadcastify.js` and `server/broadcastify-adapter.js` (Broadcastify adapter, server-side), and `saved-areas.js` (saved areas and notification preferences).
- The mobile app already exists as an Expo React Native scaffold in `~/workspace/trace-mobile/`, with map, incidents, report, settings, saved places, audio, insights, and route overview, using the same TRACE identity. It is not in GitHub yet and is not store-ready: it needs a backend, approved Broadcastify access, real accounts, and developer accounts.

## Store readiness, still open

- Apple Developer, $99 per year, and Google Play Developer, $25 one-time, both in Miah's name. Neither is created here.
- Backend: API, authentication, persistent database, Broadcastify integration, incident processing, push notifications. None is deployed.
- Broadcastify: Infrastructure Developer Program application submitted Dec 10, 2026, approval and credentials pending.
- Store assets, screenshots, privacy policy, data safety and App Privacy answers, and real-device testing on iPhone and Android.

## Comparison with CryptKey

|  | CryptKey | TRACE |
|---|---|---|
| Website inspiration | Cisco Duo | Citizen |
| Target audience | Businesses and organizations | Consumers and families |
| Website purpose | Enterprise product marketing | Mobile app marketing |
| Mobile application | iOS and Android | iOS and Android |
| Web administration console | Yes | Internal administrators only |
| Public web application | No | No |
| Primary call to action | Get started | Download the app |
