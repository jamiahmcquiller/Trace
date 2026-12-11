// Wiring test: app.js delegates feed selection to coverage.js
// (loaded before app.js in dev/index.html) and does not poll when
// no verified feed exists. Runs the real app.js in a vm with DOM
// stubs, so no browser and no network are needed.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadApp(withCoverage) {
  const hooks = { fetchCalled: false, statusText: "" };
  const statusEl = {};
  Object.defineProperty(statusEl, "textContent", {
    get() { return hooks.statusText; },
    set(v) { hooks.statusText = String(v); },
  });
  const sandbox = {
    console,
    hooks,
    statusEl,
    setInterval: () => 0,
    clearInterval: () => {},
    document: {
      addEventListener: () => {},
      getElementById: () => null,
      querySelector: () => statusEl,
    },
    navigator: {},
    alert: () => {},
    fetch: () => { hooks.fetchCalled = true; return Promise.resolve({ ok: true, json: async () => ({ calls: [] }) }); },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  const root = path.join(__dirname, "..");
  if (withCoverage) {
    vm.runInContext(fs.readFileSync(path.join(root, "coverage.js"), "utf8"), sandbox, { filename: "coverage.js" });
  }
  vm.runInContext(fs.readFileSync(path.join(root, "app.js"), "utf8"), sandbox, { filename: "app.js" });
  return sandbox;
}

test("Flint delegates to the Washtenaw fallback via TraceCoverage", () => {
  const ctx = loadApp(true);
  const sys = vm.runInContext("selectSystemForLocation(43.0126, -83.7125)", ctx);
  assert.equal(sys.shortName, "mpscswc");
  assert.match(sys.name, /fallback/);
  assert.match(sys.note, /fallback/i);
});

test("Washtenaw resolves to its own system, not a fallback", () => {
  const ctx = loadApp(true);
  const sys = vm.runInContext("selectSystemForLocation(42.28, -83.74)", ctx);
  assert.equal(sys.shortName, "mpscswc");
  assert.doesNotMatch(sys.name, /fallback/);
});

test("Detroit delegates to the Washtenaw fallback, not to Flint", () => {
  const ctx = loadApp(true);
  const sys = vm.runInContext("selectSystemForLocation(42.3314, -83.0458)", ctx);
  assert.equal(sys.shortName, "mpscswc");
  assert.match(sys.name, /fallback/);
});

test("Chicago and Las Vegas resolve to no verified feed", () => {
  const ctx = loadApp(true);
  for (const [lat, lng] of [[41.8781, -87.6298], [36.1699, -115.1398]]) {
    const sys = vm.runInContext(`selectSystemForLocation(${lat}, ${lng})`, ctx);
    assert.equal(sys.shortName, "");
    assert.equal(sys.name, "No verified live feed");
  }
});

test("Without coverage.js the built-in selection still works", () => {
  const ctx = loadApp(false);
  const flint = vm.runInContext("selectSystemForLocation(43.0126, -83.7125)", ctx);
  assert.equal(flint.shortName, "mpscswc");
  assert.match(flint.name, /Flint-area fallback/);
  const chicago = vm.runInContext("selectSystemForLocation(41.8781, -87.6298)", ctx);
  assert.notEqual(chicago.shortName, "");
});

test("loadOpenMHzCalls does not fetch when there is no verified feed", async () => {
  const ctx = loadApp(true);
  vm.runInContext("activeSystem = selectSystemForLocation(41.8781, -87.6298)", ctx);
  await vm.runInContext("loadOpenMHzCalls(true)", ctx);
  assert.equal(ctx.hooks.fetchCalled, false);
  assert.match(ctx.hooks.statusText, /No verified live feed/);
});
