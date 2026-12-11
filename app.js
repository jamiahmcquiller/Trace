// Trace App – Location-based crime awareness + dynamic OpenMHz
// Centers on user location and selects the closest available OpenMHz system.
// Data model matches Crime Radar style (public scanner + approximate mapping).

const UM_FLINT = [43.0126, -83.7125];

// Deployed Cloudflare Worker proxy, bypasses CORS for OpenMHz.
const PROXY_URL = "https://trace-proxy.jamiahmcquiller.workers.dev";

const POLL_INTERVAL_MS = 45000; // check for new calls every 45 seconds

const OPENMHZ_SYSTEMS = [
  { shortName: "mpscswc", name: "MPSCS Washtenaw County", lat: 42.28, lng: -83.74, note: "Ann Arbor / SE Michigan" },
  { shortName: "hocops", name: "Houghton County PoliceFireEMS", lat: 47.12, lng: -88.57, note: "Upper Peninsula" },
];

const SAMPLE_INCIDENTS = [
  { id: 1, type: "Shooting", lat: 43.015, lng: -83.70, time: "2026-11-13T14:22:00Z", description: "Shots fired reported near campus area. Units responding.", source: "Scanner Feed", severity: "high" },
  { id: 2, type: "Robbery", lat: 43.008, lng: -83.72, time: "2026-11-13T13:45:00Z", description: "Armed robbery at convenience store on University Ave.", source: "Official Report", severity: "high" },
  { id: 3, type: "Assault", lat: 43.018, lng: -83.705, time: "2026-11-13T12:10:00Z", description: "Assault reported outside residence hall.", source: "User Report", severity: "medium" },
  { id: 4, type: "Theft", lat: 43.010, lng: -83.718, time: "2026-11-13T11:30:00Z", description: "Vehicle break-in in parking structure.", source: "Scanner Feed", severity: "low" },
  { id: 5, type: "Vandalism", lat: 43.005, lng: -83.715, time: "2026-11-13T10:15:00Z", description: "Graffiti and property damage near downtown.", source: "Official Report", severity: "low" },
  { id: 6, type: "Shooting", lat: 43.020, lng: -83.695, time: "2026-11-12T22:40:00Z", description: "Earlier shots fired call. Scene secured.", source: "Scanner Feed", severity: "high" },
];

const CRIME_TYPES = ["Shooting", "Robbery", "Assault", "Theft", "Vandalism", "Burglary", "Other"];

// Risk rating: severity mapped to a word, not a separate assessment.
function riskLabel(severity) {
  return severity === "high" ? "High" : severity === "medium" ? "Medium" : "Low";
}

// Short structured summary, derived from the incident's own fields
// only (type, time, duration, talkgroup, source). Not AI
// summarisation and not verified: it restates dispatch data.
function incidentSummary(inc) {
  const time = new Date(inc.time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const duration = typeof inc.durationSeconds === "number" ? ` Call lasted ${inc.durationSeconds}s.` : "";
  const talkgroup = inc.talkgroup ? ` Talkgroup ${inc.talkgroup}.` : "";
  return `${inc.type} reported ${time}.${duration}${talkgroup} Source: ${inc.source}. Locations are approximate.`;
}

// Original dispatch audio URL for an OpenMHz call, or undefined
// when the API did not provide one. Never invent a URL from a
// filename alone.
function audioUrlForCall(call) {
  const url = call.url || call.URL;
  return typeof url === "string" && url.startsWith("http") ? url : undefined;
}

// Activity log view: "recent" (all, newest first) or "local"
// (within 5 km of the current centre, newest first).
let feedView = "recent";

let map, markers = [], activeFilters = new Set(CRIME_TYPES), user = null;
let currentCenter = UM_FLINT;
let incidents = [...SAMPLE_INCIDENTS];
let activeSystem = OPENMHZ_SYSTEMS[0];
let lastCallTime = null;
let pollTimer = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    user = { email: document.getElementById("email").value };
    showApp();
  });
  document.getElementById("showCreate").addEventListener("click", () => alert("Account creation is simulated in this prototype."));
  document.getElementById("logoutBtn").addEventListener("click", () => {
    user = null;
    if (pollTimer) clearInterval(pollTimer);
    document.getElementById("app").classList.add("hidden");
    document.getElementById("authScreen").classList.remove("hidden");
  });

  document.getElementById("filterBtn").addEventListener("click", () => {
    document.getElementById("filterPanel").classList.toggle("hidden");
  });
  document.getElementById("clearFilters").addEventListener("click", () => {
    activeFilters = new Set(CRIME_TYPES);
    renderFilters();
    renderIncidents();
  });

  document.getElementById("reportBtn").addEventListener("click", openReportModal);
  document.getElementById("insightsBtn").addEventListener("click", openInsightsModal);
  document.getElementById("feedRecentBtn").addEventListener("click", () => {
    feedView = "recent";
    document.getElementById("feedRecentBtn").classList.add("bg-[#B7E445]", "text-[#20262E]");
    document.getElementById("feedLocalBtn").classList.remove("bg-[#B7E445]", "text-[#20262E]");
    renderIncidents();
  });
  document.getElementById("feedLocalBtn").addEventListener("click", () => {
    feedView = "local";
    document.getElementById("feedLocalBtn").classList.add("bg-[#B7E445]", "text-[#20262E]");
    document.getElementById("feedRecentBtn").classList.remove("bg-[#B7E445]", "text-[#20262E]");
    renderIncidents();
  });
  document.getElementById("settingsBtn").addEventListener("click", openSettingsModal);
  document.getElementById("modalClose").addEventListener("click", () => {
    document.getElementById("modal").classList.add("hidden");
  });

  renderFilters();
});

function showApp() {
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  initMap();
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function selectSystemForLocation(lat, lng) {
  // Delegate to the shared coverage registry (coverage.js, loaded
  // before app.js in dev/index.html) when it is available. Flint
  // resolves to the Washtenaw fallback, Chicago and Las Vegas to no
  // verified feed. The built-in logic below is kept as fallback.
  const tc = (typeof globalThis !== "undefined" && globalThis.TraceCoverage) || null;
  if (tc && typeof tc.selectFeedForLocation === "function") {
    try {
      const feed = tc.selectFeedForLocation(lat, lng);
      if (feed && feed.provider === "openmhz" && feed.shortName) {
        const sys = OPENMHZ_SYSTEMS.find((s) => s.shortName === feed.shortName);
        if (sys) {
          return { ...sys, name: feed.isFallback ? `${sys.name} (fallback)` : sys.name, note: feed.reason };
        }
      }
      if (feed && feed.provider === "none") {
        return { shortName: "", name: "No verified live feed", lat, lng, note: feed.reason };
      }
    } catch (err) {
      console.warn("TraceCoverage feed selection failed, using built-in selection:", err);
    }
  }
  if (lat > 42.8 && lat < 43.3 && lng > -84.1 && lng < -83.3) {
    return { ...OPENMHZ_SYSTEMS[0], name: "Washtenaw (Flint-area fallback)", note: "No public Genesee OpenMHz system" };
  }
  if (lat > 42.1 && lat < 42.6 && lng > -83.4 && lng < -82.7) {
    return { ...OPENMHZ_SYSTEMS[0], name: "Washtenaw (Detroit-metro fallback)", note: "Closest public system to Detroit" };
  }
  let best = OPENMHZ_SYSTEMS[0];
  let bestDist = Infinity;
  for (const sys of OPENMHZ_SYSTEMS) {
    const d = haversineKm(lat, lng, sys.lat, sys.lng);
    if (d < bestDist) {
      bestDist = d;
      best = sys;
    }
  }
  return best;
}

function initMap() {
  if (map) return;
  map = L.map("map").setView(UM_FLINT, 14);

  // Fix OSM 403: OpenStreetMap now requires a valid Referer header
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    referrerPolicy: "strict-origin-when-cross-origin",
    maxZoom: 19
  }).addTo(map);

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        currentCenter = [pos.coords.latitude, pos.coords.longitude];
        activeSystem = selectSystemForLocation(currentCenter[0], currentCenter[1]);
        map.setView(currentCenter, 14);
        updateLocationLabel(`${activeSystem.name}`);
        L.circleMarker(currentCenter, {
          radius: 8,
          fillColor: "#B7E445",
          color: "#20262E",
          weight: 2,
          fillOpacity: 0.9
        }).addTo(map).bindPopup("<b>You are here</b>");
        startCallPolling();
      },
      (err) => {
        console.warn("Geolocation denied or failed:", err.message);
        activeSystem = selectSystemForLocation(UM_FLINT[0], UM_FLINT[1]);
        updateLocationLabel(`UM-Flint • ${activeSystem.name}`);
        L.marker(UM_FLINT).addTo(map).bindPopup("<b>University of Michigan–Flint</b><br>Campus center");
        startCallPolling();
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  } else {
    activeSystem = selectSystemForLocation(UM_FLINT[0], UM_FLINT[1]);
    updateLocationLabel(`UM-Flint • ${activeSystem.name}`);
    L.marker(UM_FLINT).addTo(map).bindPopup("<b>University of Michigan–Flint</b><br>Campus center");
    startCallPolling();
  }

  incidents.forEach(addMarker);
  renderIncidents();
}

function startCallPolling() {
  loadOpenMHzCalls(true); // initial full load
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => loadOpenMHzCalls(false), POLL_INTERVAL_MS);
}

function updateLocationLabel(text) {
  const el = document.querySelector("header p.text-xs");
  if (el) el.textContent = text;
}

function addMarker(inc) {
  const color = inc.severity === "high" ? "#F0A23A" : inc.severity === "medium" ? "#F0A23A" : "#B7E445";
  const marker = L.circleMarker([inc.lat, inc.lng], {
    radius: 10,
    fillColor: color,
    color: "#20262E",
    weight: 2,
    opacity: 1,
    fillOpacity: 0.85
  }).addTo(map);

  marker.bindPopup(`
    <strong>${inc.type}</strong><br>
    ${new Date(inc.time).toLocaleString()}<br>
    ${inc.description}<br>
    <small>Source: ${inc.source}</small><br>
    <button onclick="showDetails(${inc.id})" class="mt-1 text-[#B7E445] text-sm">View Details</button>
  `);
  marker.incident = inc;
  markers.push(marker);
}

function renderIncidents() {
  const list = document.getElementById("incidentList");
  list.innerHTML = "";
  let filtered = incidents.filter(i => activeFilters.has(i.type));
  if (feedView === "local") {
    filtered = filtered.filter(i => haversineKm(currentCenter[0], currentCenter[1], i.lat, i.lng) <= 5);
  }
  filtered.sort((a, b) => new Date(b.time) - new Date(a.time));

  filtered.forEach(inc => {
    const el = document.createElement("div");
    el.className = "p-3 rounded-lg bg-[#2a323c]/80 hover:bg-[#323a45] cursor-pointer border border-[#687586]/40 incident-card";
    el.innerHTML = `
      <div class="flex justify-between items-start">
        <span class="font-medium text-sm">${inc.type}</span>
        <span class="text-xs text-[#687586]">${new Date(inc.time).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
      </div>
      <p class="text-xs text-[#F4F6F8]/80 mt-1 line-clamp-2">${inc.description}</p>
      <p class="text-xs text-[#687586] mt-1">${incidentSummary(inc)}</p>
      <p class="text-xs text-[#687586] mt-1">${inc.source}${inc.audioUrl ? " • Audio" : ""} • Risk: ${riskLabel(inc.severity)}</p>
    `;
    el.onclick = () => {
      map.setView([inc.lat, inc.lng], 16);
      showDetails(inc.id);
    };
    list.appendChild(el);
  });

  markers.forEach(m => {
    if (activeFilters.has(m.incident.type)) m.addTo(map);
    else map.removeLayer(m);
  });
}

function renderFilters() {
  const container = document.getElementById("filterOptions");
  container.innerHTML = "";
  CRIME_TYPES.forEach(type => {
    const label = document.createElement("label");
    label.className = "flex items-center gap-2 cursor-pointer";
    const checked = activeFilters.has(type);
    label.innerHTML = `<input type="checkbox" ${checked ? "checked" : ""} class="rounded accent-[#B7E445]"> ${type}`;
    label.querySelector("input").onchange = (e) => {
      if (e.target.checked) activeFilters.add(type);
      else activeFilters.delete(type);
      renderIncidents();
    };
    container.appendChild(label);
  });
}

function showDetails(id) {
  const inc = incidents.find(i => i.id === id);
  if (!inc) return;
  const isLive = String(inc.id).startsWith("omhz-");
  const audioHtml = inc.audioUrl
    ? `<p class="text-sm mt-3"><strong>Original dispatch audio</strong></p>
       <audio controls preload="none" src="${inc.audioUrl}" class="w-full mt-1"></audio>
       <p class="text-xs text-[#687586]">Recording from the live scanner call, linked from OpenMHz.</p>`
    : `<p class="text-xs mt-3 text-[#687586]">${isLive ? "Audio unavailable: OpenMHz did not provide a recording link for this call." : "Audio unavailable: sample incidents and user reports have no recording."}</p>`;
  document.getElementById("modalTitle").textContent = inc.type;
  document.getElementById("modalBody").innerHTML = `
    <p class="text-sm text-[#F4F6F8]/90 mb-2">${inc.description}</p>
    <p class="text-xs text-[#F4F6F8]/90 mb-2">${incidentSummary(inc)}</p>
    <p class="text-xs text-[#687586]">Summary derived from dispatch data (type, time, duration, source). Not verified, not AI summarisation.</p>
    <p class="text-xs"><strong>Time:</strong> ${new Date(inc.time).toLocaleString()}</p>
    <p class="text-xs"><strong>Location:</strong> Approximate (near current view)</p>
    <p class="text-xs"><strong>Source:</strong> ${inc.source}</p>
    <p class="text-xs"><strong>Risk:</strong> ${riskLabel(inc.severity)} (${inc.severity})</p>
    ${audioHtml}
    <p class="text-xs mt-2 text-[#687586]">Not an official report. Based on public scanner-style data (like Crime Radar). Verify with official sources. Locations are approximate because radio calls rarely include precise GPS.</p>
    <button class="mt-3 text-sm text-[#B7E445]" onclick="alert('Share feature simulated')">Share Alert</button>
  `;
  document.getElementById("modal").classList.remove("hidden");
}

function buildCallDescription(call) {
  const tg = call.talkgroupNum || call.talkgroup || "unknown";
  const len = call.len || call.duration || "?";
  const type = guessTypeFromTalkgroup(tg);
  const timeStr = call.time ? new Date(call.time).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', second:'2-digit'}) : "recent";
  return `Live scanner call at ${timeStr} on talkgroup ${tg} (${len}s). Possible ${type.toLowerCase()} activity.`;
}

async function loadOpenMHzCalls(isInitial = false) {
  const statusEl = document.querySelector("header p.text-xs");
  // No verified feed for this area (Chicago, Las Vegas, and other
  // uncovered regions resolve here via coverage.js). Do not poll
  // with an empty system id; sample data stays on screen.
  if (!activeSystem.shortName) {
    if (statusEl) statusEl.textContent = "No verified live feed for this area. Sample data only.";
    return;
  }
  if (statusEl && isInitial) statusEl.textContent = `Loading recent calls from ${activeSystem.name}…`;

  // Prefer /calls/newer when we have a last timestamp; fall back to full list
  let endpoint = `/${activeSystem.shortName}/calls`;
  if (!isInitial && lastCallTime) {
    // OpenMHz newer endpoint expects a special timestamp format in some cases;
    // for simplicity we re-fetch the recent list and de-dupe by ID.
    endpoint = `/${activeSystem.shortName}/calls`;
  }

  const direct = `https://api.openmhz.com${endpoint}`;
  const api = PROXY_URL
    ? `${PROXY_URL.replace(/\/$/, "")}?shortName=${encodeURIComponent(activeSystem.shortName)}`
    : direct;

  try {
    const res = await fetch(api, { mode: "cors" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const calls = data.calls || data || [];

    const recent = calls.slice(0, isInitial ? 15 : 8);
    let added = 0;
    recent.forEach((call, idx) => {
      const id = `omhz-${call._id || call.id || (call.time + "-" + idx)}`;
      if (incidents.some(i => i.id === id)) return;

      const offsetLat = (Math.random() - 0.5) * 0.03;
      const offsetLng = (Math.random() - 0.5) * 0.03;
      const type = guessTypeFromTalkgroup(call.talkgroupNum || call.talkgroup || "");
      const duration = call.len || call.duration;
      const newInc = {
        id,
        type,
        lat: currentCenter[0] + offsetLat,
        lng: currentCenter[1] + offsetLng,
        time: call.time || new Date().toISOString(),
        description: buildCallDescription(call),
        source: `OpenMHz live (${activeSystem.shortName})`,
        severity: type === "Shooting" || type === "Robbery" ? "high" : "medium",
        audioUrl: audioUrlForCall(call),
        durationSeconds: typeof duration === "number" ? duration : undefined,
        talkgroup: String(call.talkgroupNum || call.talkgroup || ""),
        rawCall: call // keep original metadata
      };
      incidents.unshift(newInc);
      addMarker(newInc);
      added++;

      // track newest time
      if (call.time && (!lastCallTime || new Date(call.time) > new Date(lastCallTime))) {
        lastCallTime = call.time;
      }
    });

    // Keep list from growing forever
    if (incidents.length > 80) incidents = incidents.slice(0, 80);

    renderIncidents();
    if (statusEl) {
      const now = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
      statusEl.textContent = added
        ? `+${added} live calls • ${activeSystem.name} • ${now}`
        : `Live • ${activeSystem.name} • ${now}`;
    }
  } catch (err) {
    console.warn("OpenMHz fetch failed:", err);
    if (statusEl) {
      statusEl.textContent = PROXY_URL
        ? `${activeSystem.name} proxy error`
        : `${activeSystem.name} unavailable (CORS – set PROXY_URL)`;
    }
  }
}

function guessTypeFromTalkgroup(tg) {
  const t = String(tg).toLowerCase();
  if (t.includes("shoot") || t.includes("shots") || t.includes("gun") || t.includes("weapon")) return "Shooting";
  if (t.includes("rob") || t.includes("theft") || t.includes("burglar")) return "Robbery";
  if (t.includes("assault") || t.includes("fight") || t.includes("battery")) return "Assault";
  if (t.includes("fire") || t.includes("ems") || t.includes("medical")) return "Other";
  return "Other";
}

function openInsightsModal() {
  const now = Date.now();
  const last24h = incidents.filter(i => now - new Date(i.time).getTime() <= 24 * 60 * 60 * 1000).length;
  const liveCount = incidents.filter(i => String(i.id).startsWith("omhz-")).length;
  const counts = CRIME_TYPES.map(t => ({ type: t, count: incidents.filter(i => i.type === t).length }))
    .sort((a, b) => b.count - a.count);
  const mostCommon = counts[0] && counts[0].count ? `${counts[0].type} (${counts[0].count})` : "None yet";
  const liveNote = liveCount > 0 ? "Live calls plus the sample set." : "Sample data, Nov 2026 (live feed off).";
  document.getElementById("modalTitle").textContent = "City Insights";
  document.getElementById("modalBody").innerHTML = `
    <p class="text-xs text-[#687586] mb-3">Flint area, from the incidents loaded in this app. ${liveNote} Not official statistics.</p>
    <p class="text-sm"><strong>Total incidents loaded:</strong> ${incidents.length}</p>
    <p class="text-sm"><strong>In the last 24 hours:</strong> ${last24h}</p>
    <p class="text-sm"><strong>Live calls:</strong> ${liveCount}</p>
    <p class="text-sm"><strong>Most common type:</strong> ${mostCommon}</p>
    <div class="mt-3 space-y-1">
      ${counts.map(c => `<p class="text-xs flex justify-between"><span>${c.type}</span><span>${c.count}</span></p>`).join("")}
    </div>
    <p class="text-xs mt-3 text-[#687586]">Counts are from the data on this device only. Sample incidents are from Nov 2026 and are not current. Live calls are approximate: radio traffic rarely includes precise GPS, and many Genesee County talkgroups are encrypted, so coverage near Flint is sparse.</p>
  `;
  document.getElementById("modal").classList.remove("hidden");
}

function openReportModal() {
  document.getElementById("modalTitle").textContent = "Report an Incident";
  document.getElementById("modalBody").innerHTML = `
    <select id="reportType" class="w-full mb-3 px-3 py-2 bg-[#2a323c] rounded-lg border border-[#687586]/40">
      ${CRIME_TYPES.map(t => `<option>${t}</option>`).join("")}
    </select>
    <textarea id="reportDesc" placeholder="Describe what you observed..." class="w-full mb-3 px-3 py-2 bg-[#2a323c] rounded-lg h-24 border border-[#687586]/40"></textarea>
    <button id="submitReport" class="w-full bg-[#B7E445] hover:bg-[#c5ed6a] text-[#20262E] py-2 rounded-lg font-medium">Submit Report</button>
    <p class="text-xs text-[#687586] mt-2">Reports are local-only in this prototype.</p>
  `;
  document.getElementById("modal").classList.remove("hidden");
  document.getElementById("submitReport").onclick = () => {
    const type = document.getElementById("reportType").value;
    const desc = document.getElementById("reportDesc").value || "User-reported incident";
    const newInc = {
      id: Date.now(),
      type,
      lat: currentCenter[0] + (Math.random()-0.5)*0.02,
      lng: currentCenter[1] + (Math.random()-0.5)*0.02,
      time: new Date().toISOString(),
      description: desc,
      source: "User Report",
      severity: "medium"
    };
    incidents.unshift(newInc);
    addMarker(newInc);
    renderIncidents();
    document.getElementById("modal").classList.add("hidden");
    alert("Report submitted (simulated). Pin added near your location.");
  };
}

function openSettingsModal() {
  document.getElementById("modalTitle").textContent = "Settings & Data Sources";
  document.getElementById("modalBody").innerHTML = `
    <div class="space-y-3 text-sm">
      <p><strong>Map center:</strong> ${currentCenter.map(n => n.toFixed(4)).join(", ")}</p>
      <p><strong>Active system:</strong> ${activeSystem.name} (${activeSystem.shortName})<br>
      ${activeSystem.note || ""}</p>
      <p class="text-[#687586]">Proxy: <code class="text-xs">${PROXY_URL || "(none – direct / CORS limited)"}</code></p>
      <p class="text-xs">Polling every ${POLL_INTERVAL_MS/1000}s for new calls.</p>
      <hr class="border-[#687586]/40">
      <p class="text-xs"><strong>Real-time calls:</strong> New scanner transmissions are fetched on a short interval and turned into incidents using the actual call time, talkgroup, and duration. Locations remain approximate (radio traffic rarely includes GPS).</p>
      <p class="text-xs"><strong>Better local coverage:</strong> Genesee County is better served by Broadcastify Calls. See broadcastify-application-template.md to apply for their Client API.</p>
    </div>
  `;
  document.getElementById("modal").classList.remove("hidden");
}

window.showDetails = showDetails;
