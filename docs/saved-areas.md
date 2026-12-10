# Saved areas and notifications

Added Dec 10, 2026. Implementation is `saved-areas.js`. Tests are in `tests/saved-areas.test.js`.

## Storage

Saved areas live in the browser on the user's own device, in localStorage under `trace.savedAreas.v1`. Notification preferences live under `trace.notificationPrefs.v1`. There is no server, no account sync, and no push backend yet.

## Schema, version 1

An area has: `id`, `label` (max 80 characters), `lat`, `lng`, `radiusKm` (1 to 50), `categories` (a subset of the TRACE categories), `notify` (true by default), `createdAt`, and `version: 1`.

Limits: at most 10 saved areas. A radius outside 1 to 50 km, an invalid coordinate, or a missing label is rejected with a plain error, not silently corrected.

## Matching

An incident matches an area when its type is in the area categories and its distance from the area center is within the radius. Incidents with no coordinates never match. Matching is for in-app alerts only.

## Notifications, stated plainly

Preferences default to disabled, with channel `in-app`. Setting the channel to anything else is ignored and kept as `in-app`, because no push backend is configured. Do not claim push notifications, email alerts, or SMS alerts until a backend for them exists and is tested.

## API

`TraceSavedAreas.createSavedAreas(storage)` returns `list`, `add`, `remove`, `clear`, `matches`, `areasForIncident`, `getPrefs`, and `setPrefs`. In Node tests, pass an in-memory storage object; in the browser, localStorage is used by default.
