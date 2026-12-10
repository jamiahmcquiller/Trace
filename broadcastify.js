// TRACE Broadcastify client adapter.
// Client-side only. No credentials, no keys, no secrets in this file.
// Live Broadcastify access is pending: the Infrastructure Developer Program
// application was submitted Dec 10, 2026, approval and credentials are pending.
// Until then this adapter runs in fixture mode or reports unavailable.
// It never guesses a Broadcastify endpoint, never constructs an audio URL,
// and never presents a synthetic call as a real incident.

const BROADCASTIFY_STATUS = {
  program: "Broadcastify Infrastructure Developer Program",
  application: "submitted",
  submitted: "2026-12-10",
  approval: "pending",
  credentials: "none",
  note: "Client consumption endpoints are gated by the developer program and are confirmed from the developer portal after approval. The public Upload API (api.broadcastify.com/call-upload) is for ingest providers only and is not used for consumption here."
};

const ALLOWED_CALL_FIELDS = ["id", "ctid", "talkgroup", "talkgroupLabel", "time", "durationSeconds", "systemId", "audioUrl"];

// Talkgroup labels are descriptive only. Classification is a label, not a verified incident type.
function classifyTalkgroupLabel(label) {
  const t = String(label || "").toLowerCase();
  if (t.includes("shoot") || t.includes("shots") || t.includes("gun") || t.includes("weapon")) return "Shooting";
  if (t.includes("rob") || t.includes("theft") || t.includes("burglar")) return "Robbery";
  if (t.includes("assault") || t.includes("fight") || t.includes("battery")) return "Assault";
  if (t.includes("fire") || t.includes("ems") || t.includes("medical")) return "Other";
  return "Other";
}

function validAudioUrl(url) {
  return typeof url === "string" && /^https:\/\//.test(url) ? url : undefined;
}

// Normalize one provider call into a TRACE incident-shaped record.
// Geometry is null unless the provider supplies it. TRACE never invents GPS.
// Personal and tactical fields (unit ids, frequencies, raw notes) are dropped.
function normalizeCall(raw, context) {
  if (!raw || typeof raw !== "object") return null;
  const time = raw.time || raw.timestamp || raw.ts;
  const talkgroup = String(raw.talkgroup || raw.talkgroupLabel || raw.tg || "");
  if (!time || Number.isNaN(Date.parse(time))) return null;
  if (!talkgroup) return null;
  const id = raw.id || raw.callId || raw._id;
  if (!id) return null;
  const duration = typeof raw.durationSeconds === "number" ? raw.durationSeconds
    : typeof raw.len === "number" ? raw.len
    : typeof raw.duration === "number" ? raw.duration : null;
  const ctid = raw.ctid || (context && context.ctid) || null;
  return {
    id: `bcfy-${String(id)}`,
    provider: "broadcastify",
    providerCallId: String(id),
    ctid,
    type: classifyTalkgroupLabel(raw.talkgroupLabel || talkgroup),
    talkgroup,
    talkgroupLabel: raw.talkgroupLabel || talkgroup,
    time: new Date(time).toISOString(),
    durationSeconds: duration,
    systemId: raw.systemId || (context && context.systemId) || null,
    audioUrl: validAudioUrl(raw.audioUrl || raw.url || raw.URL),
    lat: null,
    lng: null,
    locationConfidence: "low",
    geometry: null,
    source: "Broadcastify Calls",
    verificationStatus: "preliminary",
    fixture: Boolean(raw.fixture),
    summary: `Broadcastify call on talkgroup ${talkgroup} at ${new Date(time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}${duration ? `, ${duration}s` : ""}. Preliminary dispatch information, not a verified incident. Location is not supplied by the provider.`
  };
}

function dedupeCalls(calls) {
  const seen = new Set();
  return (calls || []).filter((c) => {
    if (!c || seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });
}

// Clearly labelled synthetic fixtures. For tests and UI development only.
// Never presented as live data: fixture is true, audio is absent, and the
// summary says synthetic in plain language.
function getFixtureCalls() {
  return [
    {
      id: "bcfy-fixture-001",
      provider: "broadcastify",
      providerCallId: "fixture-001",
      ctid: 1251,
      type: "Other",
      talkgroup: "Fire Dispatch (synthetic)",
      talkgroupLabel: "Fire Dispatch (synthetic)",
      time: "2026-12-10T12:00:00Z",
      durationSeconds: 42,
      systemId: null,
      audioUrl: undefined,
      lat: null,
      lng: null,
      locationConfidence: "low",
      geometry: null,
      source: "Broadcastify Calls",
      verificationStatus: "synthetic",
      fixture: true,
      summary: "Synthetic fixture for testing only, not a real incident. Broadcastify call on talkgroup Fire Dispatch (synthetic), 42s."
    },
    {
      id: "bcfy-fixture-002",
      provider: "broadcastify",
      providerCallId: "fixture-002",
      ctid: 1251,
      type: "Other",
      talkgroup: "EMS Dispatch (synthetic)",
      talkgroupLabel: "EMS Dispatch (synthetic)",
      time: "2026-12-10T12:05:00Z",
      durationSeconds: 31,
      systemId: null,
      audioUrl: undefined,
      lat: null,
      lng: null,
      locationConfidence: "low",
      geometry: null,
      source: "Broadcastify Calls",
      verificationStatus: "synthetic",
      fixture: true,
      summary: "Synthetic fixture for testing only, not a real incident. Broadcastify call on talkgroup EMS Dispatch (synthetic), 31s."
    }
  ];
}

// Spending and usage guard. Default monthly limit is 0, so live calls are
// blocked until an operator sets an explicit limit. No charges are incurred
// by this adapter on its own.
class BroadcastifyUsage {
  constructor(options) {
    const o = options || {};
    this.monthlyLimit = Number.isFinite(o.monthlyLimit) ? o.monthlyLimit : 0;
    this.used = 0;
    this.blocked = 0;
    this.month = o.month || new Date().toISOString().slice(0, 7);
  }
  canSpend(n) {
    return this.used + (n || 1) <= this.monthlyLimit;
  }
  record(n) {
    const count = n || 1;
    if (!this.canSpend(count)) { this.blocked += count; return false; }
    this.used += count;
    return true;
  }
  remaining() { return Math.max(0, this.monthlyLimit - this.used); }
  toJSON() { return { month: this.month, monthlyLimit: this.monthlyLimit, used: this.used, remaining: this.remaining(), blocked: this.blocked }; }
}

// Fetch calls through a TRACE server proxy. The proxy holds the credential
// and calls the Broadcastify client API; the browser never sees the key.
// config.proxyUrl is a TRACE server URL, not a Broadcastify URL.
async function fetchBroadcastifyCalls(config) {
  const cfg = config || {};
  if (cfg.mode === "fixture") {
    return { status: "fixture", calls: getFixtureCalls(), usage: cfg.usage ? cfg.usage.toJSON() : null, reason: "Synthetic fixtures. Not live data." };
  }
  if (cfg.mode !== "live") {
    return { status: "unavailable", calls: [], usage: cfg.usage ? cfg.usage.toJSON() : null, reason: "Broadcastify live access is pending approval (application submitted Dec 10, 2026). No credentials are configured." };
  }
  if (!cfg.proxyUrl) {
    return { status: "unavailable", calls: [], usage: cfg.usage ? cfg.usage.toJSON() : null, reason: "No TRACE Broadcastify proxy is configured. Credentials are server-side only." };
  }
  if (cfg.usage && !cfg.usage.canSpend(1)) {
    return { status: "limit_reached", calls: [], usage: cfg.usage.toJSON(), reason: "Broadcastify usage limit reached. No further calls will be fetched this month." };
  }
  const url = `${String(cfg.proxyUrl).replace(/\/$/, "")}/broadcastify/calls?ctid=${encodeURIComponent(cfg.ctid || 1251)}&limit=${encodeURIComponent(cfg.limit || 15)}`;
  const res = await fetch(url, { mode: "cors" });
  if (!res.ok) throw new Error(`Broadcastify proxy returned HTTP ${res.status}`);
  const data = await res.json();
  const raw = data.calls || data || [];
  const calls = dedupeCalls(raw.map((c) => normalizeCall(c, { ctid: cfg.ctid || 1251 })).filter(Boolean));
  if (cfg.usage) cfg.usage.record(calls.length);
  return { status: "live", calls, usage: cfg.usage ? cfg.usage.toJSON() : null, reason: "Live calls from the TRACE Broadcastify proxy." };
}

const TraceBroadcastify = { BROADCASTIFY_STATUS, ALLOWED_CALL_FIELDS, classifyTalkgroupLabel, normalizeCall, dedupeCalls, getFixtureCalls, BroadcastifyUsage, fetchBroadcastifyCalls };

if (typeof module !== "undefined" && module.exports) module.exports = TraceBroadcastify;
if (typeof globalThis !== "undefined") globalThis.TraceBroadcastify = TraceBroadcastify;
