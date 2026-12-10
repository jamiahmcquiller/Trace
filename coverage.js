// TRACE regional coverage registry.
// Pure module: no network, no DOM, no secrets. Works in the browser and in Node.
// Flint is the pilot region, not the default. Every other region resolves
// independently, and a region with no verified provider reports that plainly.
// Never represent missing coverage as zero incidents.

const REGIONS = [
  {
    id: "flint",
    label: "Flint, Michigan (Genesee County)",
    center: [43.0126, -83.7125],
    radiusKm: 40,
    pilot: true,
    status: "limited",
    openmhz: { shortName: null, status: "none", note: "No public Genesee County OpenMHz system recorded." },
    fallback: { shortName: "mpscswc", name: "MPSCS Washtenaw County", note: "Closest verified public system, not a Genesee feed." },
    broadcastify: { ctid: 1251, status: "application_submitted", submitted: "2026-12-10", credentials: "none", note: "Infrastructure Developer Program application submitted Dec 10, 2026. Approval and credentials pending." },
    evidence: "Pilot region. Live Genesee coverage is not verified."
  },
  {
    id: "washtenaw",
    label: "Ann Arbor / Washtenaw County, Michigan",
    center: [42.28, -83.74],
    radiusKm: 30,
    pilot: false,
    status: "available",
    openmhz: { shortName: "mpscswc", status: "available", note: "MPSCS Washtenaw County." },
    fallback: null,
    broadcastify: { ctid: null, status: "not_applied", credentials: "none", note: "No Broadcastify county id recorded for Washtenaw." },
    evidence: "OpenMHz calls verified Dec 9, 2026 via the Cloudflare proxy in repo history."
  },
  {
    id: "detroit",
    label: "Detroit, Michigan (Wayne County)",
    center: [42.3314, -83.0458],
    radiusKm: 40,
    pilot: false,
    status: "limited",
    openmhz: { shortName: null, status: "none", note: "No public Detroit OpenMHz system recorded." },
    fallback: { shortName: "mpscswc", name: "MPSCS Washtenaw County", note: "Closest verified public system, not a Detroit feed." },
    broadcastify: { ctid: null, status: "not_applied", credentials: "none", note: "No Broadcastify county id recorded for Wayne County." },
    evidence: "Limited. No verified Detroit-area live feed recorded."
  },
  {
    id: "houghton",
    label: "Houghton County, Michigan",
    center: [47.12, -88.57],
    radiusKm: 30,
    pilot: false,
    status: "limited",
    openmhz: { shortName: "hocops", status: "listed", note: "Houghton County PoliceFireEMS, listed in app.js." },
    fallback: null,
    broadcastify: { ctid: null, status: "not_applied", credentials: "none", note: "No Broadcastify county id recorded." },
    evidence: "Listed in app.js. Live verification is not recorded."
  },
  {
    id: "chicago",
    label: "Chicago, Illinois",
    center: [41.8781, -87.6298],
    radiusKm: 40,
    pilot: false,
    status: "unavailable",
    openmhz: { shortName: null, status: "none", note: "No verified Chicago OpenMHz system recorded." },
    fallback: null,
    broadcastify: { ctid: null, status: "not_applied", credentials: "none", note: "No Broadcastify county id recorded for Chicago." },
    evidence: "No verified provider recorded for Chicago."
  },
  {
    id: "las-vegas",
    label: "Las Vegas, Nevada (Clark County)",
    center: [36.1699, -115.1398],
    radiusKm: 40,
    pilot: false,
    status: "unavailable",
    openmhz: { shortName: null, status: "none", note: "No verified Las Vegas OpenMHz system recorded." },
    fallback: null,
    broadcastify: { ctid: null, status: "not_applied", credentials: "none", note: "No Broadcastify county id recorded for Clark County." },
    evidence: "No verified provider recorded for Las Vegas."
  }
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isFiniteCoord(lat, lng) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    Number.isFinite(lng) && Math.abs(lng) <= 180;
}

// Resolve the nearest registered region for a coordinate.
// Returns the region, distance, whether the point is inside its radius,
// the honest status, and a user-facing message. Never invents a provider.
function resolveCoverage(lat, lng) {
  if (!isFiniteCoord(lat, lng)) {
    return { region: null, distanceKm: null, insideRadius: false, status: "unknown", provider: "none", message: "Location is not a valid coordinate, so coverage cannot be resolved." };
  }
  let best = null;
  let bestDist = Infinity;
  for (const region of REGIONS) {
    const d = haversineKm(lat, lng, region.center[0], region.center[1]);
    if (d < bestDist) { bestDist = d; best = region; }
  }
  const inside = bestDist <= best.radiusKm;
  const status = inside ? best.status : "unavailable";
  const message = !inside
    ? `Outside the registered coverage area. Nearest region is ${best.label}, ${Math.round(bestDist)} km away. No verified live feed for this location.`
    : best.status === "available"
      ? `${best.label}: live feed available via OpenMHz (${best.openmhz.shortName}).`
      : best.status === "limited"
        ? `${best.label}: limited coverage. ${best.openmhz.shortName ? `OpenMHz ${best.openmhz.shortName}.` : ""} ${best.fallback ? `Fallback is ${best.fallback.name}, not a local feed.` : ""} Broadcastify: ${best.broadcastify.status.replace(/_/g, " ")}.`
        : `${best.label}: no verified live feed recorded. Sample data only.`;
  return {
    region: best,
    distanceKm: Math.round(bestDist * 10) / 10,
    insideRadius: inside,
    status,
    provider: status === "available" || status === "limited" ? "openmhz" : "none",
    broadcastifyStatus: best.broadcastify.status,
    message
  };
}

// Automatic feed switching: pick the provider for a location.
// Broadcastify is never selected live while approval is pending.
// A fallback system is labelled as a fallback, never as a local feed.
function selectFeedForLocation(lat, lng) {
  const coverage = resolveCoverage(lat, lng);
  if (coverage.status === "available") {
    return { provider: "openmhz", shortName: coverage.region.openmhz.shortName, isFallback: false, coverage, reason: `Verified OpenMHz system ${coverage.region.openmhz.shortName} for ${coverage.region.label}.` };
  }
  if (coverage.status === "limited" && coverage.region.openmhz.shortName) {
    return { provider: "openmhz", shortName: coverage.region.openmhz.shortName, isFallback: false, coverage, reason: `OpenMHz system ${coverage.region.openmhz.shortName} for ${coverage.region.label}. Live verification is not recorded.` };
  }
  if (coverage.status === "limited" && coverage.region.fallback) {
    return { provider: "openmhz", shortName: coverage.region.fallback.shortName, isFallback: true, coverage, reason: `No local OpenMHz system for ${coverage.region.label}. Using fallback ${coverage.region.fallback.name}. Locations from this feed are approximate and not local.` };
  }
  return { provider: "none", shortName: null, isFallback: false, coverage, reason: coverage.message + " Broadcastify live access is pending approval, so no live feed is selected." };
}

function coverageSummary() {
  return REGIONS.map((r) => ({ id: r.id, label: r.label, status: r.status, pilot: r.pilot, openmhz: r.openmhz.shortName, broadcastify: r.broadcastify.status }));
}

const TraceCoverage = { REGIONS, haversineKm, resolveCoverage, selectFeedForLocation, coverageSummary };

if (typeof module !== "undefined" && module.exports) module.exports = TraceCoverage;
if (typeof globalThis !== "undefined") globalThis.TraceCoverage = TraceCoverage;
