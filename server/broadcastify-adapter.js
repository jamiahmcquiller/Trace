// TRACE Broadcastify server adapter (Node, server-side only).
// Credentials live in environment variables only, never in code, logs, or
// the browser. This file is a backend module, not a browser bundle.
// Live consumption requires approval from the Broadcastify Infrastructure
// Developer Program (application submitted Dec 10, 2026, pending).
// The client consumption base URL is supplied by the operator from the
// developer portal after approval. It is not guessed here.
// The public Upload API (api.broadcastify.com/call-upload) is for ingest
// providers only and is not used for consumption.

"use strict";

const ALLOWED_FIELDS = ["id", "ctid", "talkgroup", "talkgroupLabel", "time", "durationSeconds", "systemId", "audioUrl"];

function maskSecret(value) {
  if (!value) return "(missing)";
  return `${String(value).slice(0, 4)}...${String(value).slice(-2)}`;
}

function loadConfig(env) {
  const e = env || process.env;
  const mode = e.BROADCASTIFY_MODE || "unavailable";
  const apiKey = e.BROADCASTIFY_API_KEY || "";
  const clientApiBase = e.BROADCASTIFY_CLIENT_API_BASE || "";
  const monthlyLimit = Number(e.BROADCASTIFY_MONTHLY_CREDIT_LIMIT || "0");
  const config = {
    mode,
    apiKeyPresent: Boolean(apiKey),
    apiKeyMasked: maskSecret(apiKey),
    clientApiBase,
    monthlyLimit: Number.isFinite(monthlyLimit) ? monthlyLimit : 0,
    proxyTimeoutMs: 10000
  };
  config.configured = mode === "live" && Boolean(apiKey) && Boolean(clientApiBase);
  return config;
}

class RateLimiter {
  constructor(options) {
    const o = options || {};
    this.capacity = o.capacity || 10;
    this.refillPerSecond = o.refillPerSecond || 1;
    this.tokens = this.capacity;
    this.lastRefill = Date.now();
  }
  refill() {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillPerSecond);
    this.lastRefill = now;
  }
  tryTake(n) {
    this.refill();
    const count = n || 1;
    if (this.tokens < count) return false;
    this.tokens -= count;
    return true;
  }
}

class UsageLedger {
  constructor(monthlyLimit) {
    this.monthlyLimit = Number.isFinite(monthlyLimit) ? monthlyLimit : 0;
    this.used = 0;
    this.blocked = 0;
    this.month = new Date().toISOString().slice(0, 7);
  }
  canSpend(n) { return this.used + (n || 1) <= this.monthlyLimit; }
  record(n) {
    const count = n || 1;
    if (!this.canSpend(count)) { this.blocked += count; return false; }
    this.used += count;
    return true;
  }
  remaining() { return Math.max(0, this.monthlyLimit - this.used); }
  toJSON() { return { month: this.month, monthlyLimit: this.monthlyLimit, used: this.used, remaining: this.remaining(), blocked: this.blocked }; }
}

function validAudioUrl(url) {
  return typeof url === "string" && /^https:\/\//.test(url) ? url : undefined;
}

function normalizeCall(raw, context) {
  if (!raw || typeof raw !== "object") return null;
  const time = raw.time || raw.timestamp || raw.ts;
  const talkgroup = String(raw.talkgroup || raw.talkgroupLabel || raw.tg || "");
  const id = raw.id || raw.callId || raw._id;
  if (!time || Number.isNaN(Date.parse(time)) || !talkgroup || !id) return null;
  const duration = typeof raw.durationSeconds === "number" ? raw.durationSeconds
    : typeof raw.len === "number" ? raw.len
    : typeof raw.duration === "number" ? raw.duration : null;
  return {
    id: `bcfy-${String(id)}`,
    provider: "broadcastify",
    providerCallId: String(id),
    ctid: raw.ctid || (context && context.ctid) || null,
    talkgroup,
    talkgroupLabel: raw.talkgroupLabel || talkgroup,
    time: new Date(time).toISOString(),
    durationSeconds: duration,
    systemId: raw.systemId || null,
    audioUrl: validAudioUrl(raw.audioUrl || raw.url || raw.URL),
    lat: null,
    lng: null,
    locationConfidence: "low",
    geometry: null,
    source: "Broadcastify Calls",
    verificationStatus: "preliminary",
    fixture: false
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

function createAdapter(env, fetchImpl) {
  const config = loadConfig(env);
  const limiter = new RateLimiter({ capacity: 10, refillPerSecond: 1 });
  const ledger = new UsageLedger(config.monthlyLimit);
  const fetchFn = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
  return {
    config,
    limiter,
    ledger,
    async fetchCalls(options) {
      const o = options || {};
      if (!config.configured) {
        return { status: "not_configured", calls: [], usage: ledger.toJSON(), reason: "Broadcastify live access is not configured. Application submitted Dec 10, 2026, approval pending. Set BROADCASTIFY_MODE=live, BROADCASTIFY_API_KEY, and BROADCASTIFY_CLIENT_API_BASE from the developer portal after approval." };
      }
      if (!limiter.tryTake(1)) {
        return { status: "rate_limited", calls: [], usage: ledger.toJSON(), reason: "Local rate limit reached. Try again shortly." };
      }
      if (!ledger.canSpend(1)) {
        return { status: "limit_reached", calls: [], usage: ledger.toJSON(), reason: "Monthly Broadcastify credit limit reached. No further calls will be fetched." };
      }
      const ctid = o.ctid || 1251;
      const url = `${config.clientApiBase.replace(/\/$/, "")}/calls?ctid=${encodeURIComponent(ctid)}&limit=${encodeURIComponent(o.limit || 15)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), config.proxyTimeoutMs);
      try {
        const res = await fetchFn(url, { headers: { Authorization: `Bearer ${(env || process.env).BROADCASTIFY_API_KEY}` }, signal: controller.signal });
        if (!res.ok) return { status: "provider_error", calls: [], usage: ledger.toJSON(), reason: `Broadcastify client API returned HTTP ${res.status}.` };
        const data = await res.json();
        const calls = dedupeCalls((data.calls || data || []).map((c) => normalizeCall(c, { ctid })).filter(Boolean));
        ledger.record(calls.length);
        return { status: "live", calls, usage: ledger.toJSON(), reason: "Live calls from Broadcastify, normalized and redacted server-side." };
      } finally {
        clearTimeout(timer);
      }
    }
  };
}

module.exports = { ALLOWED_FIELDS, loadConfig, maskSecret, RateLimiter, UsageLedger, normalizeCall, dedupeCalls, createAdapter };
