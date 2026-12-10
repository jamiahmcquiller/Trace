const test = require("node:test");
const assert = require("node:assert/strict");
const { BROADCASTIFY_STATUS, normalizeCall, dedupeCalls, getFixtureCalls, BroadcastifyUsage, fetchBroadcastifyCalls } = require("../broadcastify.js");

test("Broadcastify status is pending, with no credentials", () => {
  assert.equal(BROADCASTIFY_STATUS.approval, "pending");
  assert.equal(BROADCASTIFY_STATUS.credentials, "none");
  assert.equal(BROADCASTIFY_STATUS.submitted, "2026-12-10");
});

test("normalizeCall drops unit ids and frequencies, keeps only allowed fields, and leaves geometry null", () => {
  const c = normalizeCall({ id: "123", time: "2026-12-10T12:00:00Z", talkgroup: "Fire Dispatch", len: 42, src: "unit-9", freq: 851.1, audioUrl: "https://example.invalid/audio.mp3", notes: "victim name here" }, { ctid: 1251 });
  assert.equal(c.id, "bcfy-123");
  assert.equal(c.ctid, 1251);
  assert.equal(c.durationSeconds, 42);
  assert.equal(c.lat, null);
  assert.equal(c.lng, null);
  assert.equal(c.locationConfidence, "low");
  assert.equal(c.src, undefined);
  assert.equal(c.freq, undefined);
  assert.equal(c.notes, undefined);
  assert.equal(c.audioUrl, "https://example.invalid/audio.mp3");
});

test("normalizeCall rejects a call with no time or no talkgroup, and rejects a non-https audio URL", () => {
  assert.equal(normalizeCall({ id: "1", talkgroup: "Fire" }, {}), null);
  assert.equal(normalizeCall({ id: "1", time: "2026-12-10T12:00:00Z" }, {}), null);
  const c = normalizeCall({ id: "2", time: "2026-12-10T12:00:00Z", talkgroup: "Fire", audioUrl: "http://example.invalid/a.mp3" }, {});
  assert.equal(c.audioUrl, undefined);
});

test("dedupeCalls keeps the first copy of each id", () => {
  const a = normalizeCall({ id: "1", time: "2026-12-10T12:00:00Z", talkgroup: "Fire" }, {});
  const out = dedupeCalls([a, a, { ...a, id: "bcfy-2" }]);
  assert.equal(out.length, 2);
});

test("Fixtures are clearly synthetic, with no audio and no geometry", () => {
  const f = getFixtureCalls();
  assert.equal(f.length, 2);
  assert.ok(f.every((c) => c.fixture === true));
  assert.ok(f.every((c) => c.verificationStatus === "synthetic"));
  assert.ok(f.every((c) => c.audioUrl === undefined && c.lat === null));
  assert.ok(f.every((c) => c.summary.includes("Synthetic fixture")));
});

test("Usage defaults to a zero limit, so live spending is blocked until an operator sets a limit", () => {
  const u = new BroadcastifyUsage({});
  assert.equal(u.monthlyLimit, 0);
  assert.equal(u.canSpend(1), false);
  assert.equal(u.record(1), false);
  const u2 = new BroadcastifyUsage({ monthlyLimit: 5 });
  assert.equal(u2.record(2), true);
  assert.equal(u2.remaining(), 3);
});

test("fetchBroadcastifyCalls returns unavailable without live mode, and fixtures in fixture mode", async () => {
  const unavailable = await fetchBroadcastifyCalls({ mode: "unavailable" });
  assert.equal(unavailable.status, "unavailable");
  assert.deepEqual(unavailable.calls, []);
  const fixture = await fetchBroadcastifyCalls({ mode: "fixture" });
  assert.equal(fixture.status, "fixture");
  assert.equal(fixture.calls.length, 2);
});
