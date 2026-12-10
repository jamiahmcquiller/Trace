const test = require("node:test");
const assert = require("node:assert/strict");
const { createSavedAreas, memoryStorage, validateArea, MAX_AREAS } = require("../saved-areas.js");

test("A valid area saves, and an invalid coordinate is rejected", () => {
  const store = createSavedAreas(memoryStorage());
  const added = store.add({ label: "Home", lat: 43.0126, lng: -83.7125, radiusKm: 5 });
  assert.equal(added.ok, true);
  assert.equal(store.list().length, 1);
  const bad = store.add({ label: "Bad", lat: 999, lng: -83 });
  assert.equal(bad.ok, false);
});

test("An incident inside the radius and category matches, one outside does not", () => {
  const store = createSavedAreas(memoryStorage());
  const added = store.add({ label: "Campus", lat: 43.0126, lng: -83.7125, radiusKm: 5, categories: ["Shooting"] });
  const area = added.area;
  assert.equal(store.matches(area, { type: "Shooting", lat: 43.015, lng: -83.71 }), true);
  assert.equal(store.matches(area, { type: "Theft", lat: 43.015, lng: -83.71 }), false);
  assert.equal(store.matches(area, { type: "Shooting", lat: 44.0, lng: -84.0 }), false);
  assert.equal(store.matches(area, { type: "Shooting", lat: null, lng: null }), false);
});

test("Saved areas are capped at ten", () => {
  const store = createSavedAreas(memoryStorage());
  for (let i = 0; i < MAX_AREAS; i++) {
    assert.equal(store.add({ label: `Area ${i}`, lat: 43.0 + i * 0.01, lng: -83.7 }).ok, true);
  }
  assert.equal(store.add({ label: "Extra", lat: 43.0, lng: -83.7 }).ok, false);
});

test("Removing an area works, removing a missing one reports it", () => {
  const store = createSavedAreas(memoryStorage());
  const added = store.add({ label: "Home", lat: 43.0126, lng: -83.7125 });
  assert.equal(store.remove(added.area.id).ok, true);
  assert.equal(store.remove("nope").ok, false);
  assert.equal(store.list().length, 0);
});

test("Notification preferences default to in-app only and disabled", () => {
  const store = createSavedAreas(memoryStorage());
  const prefs = store.getPrefs();
  assert.equal(prefs.enabled, false);
  assert.equal(prefs.channel, "in-app");
  const set = store.setPrefs({ enabled: true, channel: "push" });
  assert.equal(set.prefs.enabled, true);
  assert.equal(set.prefs.channel, "in-app");
});

test("validateArea rejects a radius outside 1 to 50 km", () => {
  assert.equal(validateArea({ label: "X", lat: 43, lng: -83, radiusKm: 100 }).ok, false);
  assert.equal(validateArea({ label: "X", lat: 43, lng: -83, radiusKm: 5 }).ok, true);
});
