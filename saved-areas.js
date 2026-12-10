// TRACE saved areas and notification preferences.
// Prototype storage: the browser keeps saved areas in localStorage on the
// user's own device. There is no server, no account sync, and no push
// backend yet, so notifications are in-app only. That limit is stated here
// and in the UI, not hidden.

const STORAGE_KEY = "trace.savedAreas.v1";
const PREFS_KEY = "trace.notificationPrefs.v1";
const SCHEMA_VERSION = 1;
const MAX_AREAS = 10;
const CATEGORIES = ["Police", "Fire", "EMS", "Traffic", "Shooting", "Robbery", "Assault", "Theft", "Vandalism", "Burglary", "Other"];

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); }
  };
}

function defaultPrefs() {
  return { version: SCHEMA_VERSION, enabled: false, categories: [...CATEGORIES], quietHours: null, channel: "in-app", note: "In-app notifications only. No push backend is configured yet." };
}

function validateArea(input) {
  if (!input || typeof input !== "object") return { ok: false, error: "Area must be an object." };
  const label = String(input.label || "").trim();
  if (!label) return { ok: false, error: "Area needs a label." };
  if (label.length > 80) return { ok: false, error: "Label must be 80 characters or fewer." };
  const lat = Number(input.lat);
  const lng = Number(input.lng);
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) {
    return { ok: false, error: "Area needs a valid latitude and longitude." };
  }
  const radiusKm = input.radiusKm === undefined ? 5 : Number(input.radiusKm);
  if (!Number.isFinite(radiusKm) || radiusKm < 1 || radiusKm > 50) {
    return { ok: false, error: "Radius must be between 1 and 50 km." };
  }
  const categories = Array.isArray(input.categories) ? input.categories.filter((c) => CATEGORIES.includes(c)) : [...CATEGORIES];
  return { ok: true, area: { id: input.id || `area-${Date.now()}-${Math.floor(Math.random() * 10000)}`, label, lat, lng, radiusKm, categories, notify: input.notify !== false, createdAt: input.createdAt || new Date().toISOString(), version: SCHEMA_VERSION } };
}

function createSavedAreas(storage) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : memoryStorage());
  function read() {
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((a) => a && a.version === SCHEMA_VERSION) : [];
    } catch (e) { return []; }
  }
  function write(areas) { store.setItem(STORAGE_KEY, JSON.stringify(areas)); }
  return {
    list() { return read(); },
    add(input) {
      const v = validateArea(input);
      if (!v.ok) return v;
      const areas = read();
      if (areas.length >= MAX_AREAS) return { ok: false, error: `Saved areas are limited to ${MAX_AREAS}. Remove one before adding another.` };
      if (areas.some((a) => a.id === v.area.id)) return { ok: false, error: "An area with that id already exists." };
      areas.push(v.area);
      write(areas);
      return { ok: true, area: v.area };
    },
    remove(id) {
      const before = read();
      const after = before.filter((a) => a.id !== id);
      if (after.length === before.length) return { ok: false, error: "No saved area with that id." };
      write(after);
      return { ok: true };
    },
    clear() { store.removeItem(STORAGE_KEY); return { ok: true }; },
    matches(area, incident) {
      if (!area || !incident || !Number.isFinite(incident.lat) || !Number.isFinite(incident.lng)) return false;
      if (incident.lat === null || incident.lng === null) return false;
      if (area.categories.length && incident.type && !area.categories.includes(incident.type)) return false;
      return haversineKm(area.lat, area.lng, incident.lat, incident.lng) <= area.radiusKm;
    },
    areasForIncident(incident) { return read().filter((a) => a.notify && this.matches(a, incident)); },
    getPrefs() {
      try {
        const raw = store.getItem(PREFS_KEY);
        if (!raw) return defaultPrefs();
        const p = JSON.parse(raw);
        return { ...defaultPrefs(), ...p, categories: Array.isArray(p.categories) ? p.categories.filter((c) => CATEGORIES.includes(c)) : [...CATEGORIES] };
      } catch (e) { return defaultPrefs(); }
    },
    setPrefs(input) {
      const current = this.getPrefs();
      const next = { ...current, ...(input || {}) };
      if (typeof next.enabled !== "boolean") next.enabled = false;
      if (next.channel !== "in-app") next.channel = "in-app";
      store.setItem(PREFS_KEY, JSON.stringify(next));
      return { ok: true, prefs: next };
    }
  };
}

const TraceSavedAreas = { STORAGE_KEY, PREFS_KEY, SCHEMA_VERSION, MAX_AREAS, CATEGORIES, haversineKm, validateArea, createSavedAreas, memoryStorage, defaultPrefs };

if (typeof module !== "undefined" && module.exports) module.exports = TraceSavedAreas;
if (typeof globalThis !== "undefined") globalThis.TraceSavedAreas = TraceSavedAreas;
