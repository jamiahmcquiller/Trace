# Trace

Trace is a crime awareness and public safety app for Flint, Michigan. It shows nearby incidents on a map so people can see what is happening around them.

Live demo: https://jamiahmcquiller.github.io/Trace/

## Who it is for

Residents and students around the University of Michigan-Flint and Genesee County who want a quick, map-based view of public safety incidents near them.

## What it does

- Interactive Leaflet map with severity-colored incident markers, centered on your location when you allow it, falling back to UM-Flint
- Recent Incidents list with times and sources
- Filters by crime type
- Incident details for each report
- Report an incident (local simulation, placed near your location)
- Settings panel with location and data source status
- Recent police scanner calls turned into map pins when scanner data is available

## How to use it

Open the live demo and sign in with any email and password. The sign-in is a prototype only. No real account is created.

## How to run it locally

```bash
npx serve .
```

Or:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`. Allow location access for the best experience.

## Prototype limits, stated plainly

- This is a CSC-510 group project prototype, not a live police feed.
- The incidents shown are bundled sample data unless a live source is connected.
- Reporting is a local simulation. It does not send a report to police.
- Live scanner data is limited. Many Genesee County and Detroit-area police talkgroups are encrypted, OpenMHz coverage near Flint is sparse, and direct browser calls to OpenMHz are blocked by CORS. A Cloudflare Worker proxy is included in `cloudflare-worker.js` to work around the CORS block, and a Broadcastify Calls application template is in `broadcastify-application-template.md`.
- Locations from scanner traffic are approximate.

## Built by

Jamiah McQuiller, with the CSC-510 group: Emily Grey, Xzander Smith, and Michael Kelbert.

- GitHub: https://github.com/jamiahmcquiller
- Portfolio: https://jamiahmcquiller.github.io/

## License and credits

Prototype for educational and course use. Map tiles copyright OpenStreetMap contributors.
