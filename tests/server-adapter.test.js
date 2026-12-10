const test = require("node:test");
const assert = require("node:assert/strict");
const { loadConfig, RateLimiter, UsageLedger, normalizeCall, createAdapter } = require("../server/broadcastify-adapter.js");

test("loadConfig never returns the raw key, only a masked form, and is not configured without approval", () => {
  const c = loadConfig({ BROADCASTIFY_MODE: "live", BROADCASTIFY_API_KEY: "secret-key-12345", BROADCASTIFY_CLIENT_API_BASE: "", BROADCASTIFY_MONTHLY_CREDIT_LIMIT: "10" });
  assert.equal(c.apiKeyPresent, true);
  assert.equal(c.configured, false);
  assert.ok(!JSON.stringify(c).includes("secret-key-12345"));
  assert.ok(c.apiKeyMasked.startsWith("secr"));
});

test("RateLimiter allows its capacity, then blocks until refill", () => {
  const r = new RateLimiter({ capacity: 2, refillPerSecond: 0 });
  assert.equal(r.tryTake(1), true);
  assert.equal(r.tryTake(1), true);
  assert.equal(r.tryTake(1), false);
});

test("UsageLedger defaults to zero and blocks spending until a limit is set", () => {
  const u = new UsageLedger(0);
  assert.equal(u.canSpend(1), false);
  const u2 = new UsageLedger(3);
  assert.equal(u2.record(2), true);
  assert.equal(u2.remaining(), 1);
});

test("Server normalizeCall leaves geometry null and drops personal fields", () => {
  const c = normalizeCall({ id: "9", time: "2026-12-10T12:00:00Z", talkgroup: "Fire", src: "unit-1", freq: 1.1 }, { ctid: 1251 });
  assert.equal(c.lat, null);
  assert.equal(c.src, undefined);
  assert.equal(c.freq, undefined);
});

test("Adapter returns not_configured without credentials, and never calls fetch", async () => {
  let called = false;
  const adapter = createAdapter({ BROADCASTIFY_MODE: "unavailable" }, async () => { called = true; return {}; });
  const out = await adapter.fetchCalls({ ctid: 1251 });
  assert.equal(out.status, "not_configured");
  assert.equal(called, false);
  assert.deepEqual(out.calls, []);
});

test("Adapter fetches, normalizes, and records usage when configured, with a stub fetch", async () => {
  const adapter = createAdapter(
    { BROADCASTIFY_MODE: "live", BROADCASTIFY_API_KEY: "test-key", BROADCASTIFY_CLIENT_API_BASE: "https://proxy.invalid", BROADCASTIFY_MONTHLY_CREDIT_LIMIT: "10" },
    async () => ({ ok: true, json: async () => ({ calls: [{ id: "1", time: "2026-12-10T12:00:00Z", talkgroup: "Fire Dispatch", len: 30 }] }) })
  );
  const out = await adapter.fetchCalls({ ctid: 1251 });
  assert.equal(out.status, "live");
  assert.equal(out.calls.length, 1);
  assert.equal(out.calls[0].id, "bcfy-1");
  assert.equal(out.usage.used, 1);
});
