# Tests

Run from the repository root. No dependencies, no network, no credentials.

```bash
node --test tests/coverage.test.js tests/broadcastify.test.js tests/saved-areas.test.js tests/server-adapter.test.js
```

Verified Dec 10, 2026 on the new modules only: 27 tests passed, 0 failed.

## What the tests cover

- `tests/coverage.test.js`: Flint as the limited pilot with a Washtenaw fallback, Las Vegas and Chicago resolving independently as unavailable, Washtenaw available on mpscswc, Detroit limited, far-away and invalid coordinates.
- `tests/broadcastify.test.js`: pending status with no credentials, redaction and null geometry, rejection of calls with no time or talkgroup, deduplication, synthetic fixtures, zero-limit usage guard, and unavailable versus fixture fetch modes.
- `tests/saved-areas.test.js`: saving and rejecting areas, radius and category matching, the ten-area cap, removal, and in-app-only notification preferences.

## What the tests do not cover

Live provider calls, the browser map, GitHub Pages deployment, and authentication. Those need a browser check and, for live data, approved provider credentials. No live result is claimed by these tests.
