const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveCoverage, selectFeedForLocation, coverageSummary, REGIONS } = require("../coverage.js");

test("Flint resolves as the limited pilot, with a Washtenaw fallback, not a local feed", () => {
  const c = resolveCoverage(43.0126, -83.7125);
  assert.equal(c.region.id, "flint");
  assert.equal(c.region.pilot, true);
  assert.equal(c.status, "limited");
  assert.equal(c.insideRadius, true);
  const feed = selectFeedForLocation(43.0126, -83.7125);
  assert.equal(feed.provider, "openmhz");
  assert.equal(feed.shortName, "mpscswc");
  assert.equal(feed.isFallback, true);
});

test("Las Vegas resolves independently as unavailable, with no provider", () => {
  const c = resolveCoverage(36.1699, -115.1398);
  assert.equal(c.region.id, "las-vegas");
  assert.equal(c.status, "unavailable");
  const feed = selectFeedForLocation(36.1699, -115.1398);
  assert.equal(feed.provider, "none");
  assert.equal(feed.shortName, null);
});

test("Chicago resolves independently as unavailable", () => {
  const c = resolveCoverage(41.8781, -87.6298);
  assert.equal(c.region.id, "chicago");
  assert.equal(c.status, "unavailable");
});

test("Washtenaw resolves as available on mpscswc", () => {
  const feed = selectFeedForLocation(42.28, -83.74);
  assert.equal(feed.provider, "openmhz");
  assert.equal(feed.shortName, "mpscswc");
  assert.equal(feed.isFallback, false);
});

test("Detroit resolves as limited with a fallback, not as Flint", () => {
  const c = resolveCoverage(42.3314, -83.0458);
  assert.equal(c.region.id, "detroit");
  assert.notEqual(c.region.id, "flint");
  assert.equal(c.status, "limited");
});

test("A point far from every region is unavailable and names the nearest region", () => {
  const c = resolveCoverage(51.5074, -0.1278);
  assert.equal(c.status, "unavailable");
  assert.equal(c.insideRadius, false);
  assert.ok(c.message.includes("Nearest region"));
});

test("Invalid coordinates resolve as unknown, not as a region", () => {
  const c = resolveCoverage(999, 999);
  assert.equal(c.region, null);
  assert.equal(c.status, "unknown");
});

test("Coverage summary lists every region with an honest status", () => {
  const s = coverageSummary();
  assert.equal(s.length, REGIONS.length);
  assert.ok(s.every((r) => ["available", "limited", "unavailable"].includes(r.status)));
});
