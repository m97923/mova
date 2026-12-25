const $ = id => document.getElementById(id);
let map = null;
let pins = [];

function setStatus(text) { $("status").textContent = text; }

function localISODateTime() {
  const date = $("date").value;
  const time = $("time").value;
  // Build a local date and convert it to ISO-8601 UTC, as required by MOTIS.
  return new Date(`${date}T${time}:00`).toISOString();
}

function formatTime(value) {
  if (value === undefined || value === null || value === "") return "—";
  // MOTIS timestamps may be milliseconds since epoch or ISO strings.
  const date = typeof value === "number" ? new Date(value) : new Date(String(value));
  return Number.isNaN(date.getTime()) ? "—" :
    date.toLocaleTimeString("de-DE", {hour:"2-digit", minute:"2-digit"});
}

function formatDuration(seconds) {
  const minutes = Math.max(0, Math.round(Number(seconds || 0) / 60));
  return minutes < 60 ? `${minutes} Min.` : `${Math.floor(minutes / 60)} Std. ${minutes % 60} Min.`;
}

function addResult(title, summary, steps = []) {
  const article = document.createElement("article");
  article.className = "route";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = summary;
  article.append(heading, meta);
  for (const step of steps) {
    const row = document.createElement("div");
    row.className = "leg";
    row.textContent = step;
    article.append(row);
  }
  $("results").append(article);
}

async function geocode(query) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({q:query, format:"jsonv2", limit:"1"});
  const response = await fetch(url, {headers:{Accept:"application/json"}});
  if (!response.ok) throw new Error(`Ortsuche fehlgeschlagen (HTTP ${response.status}).`);
  const places = await response.json();
  if (!places.length) throw new Error(`Ort nicht gefunden: ${query}`);
  return {lat:Number(places[0].lat), lon:Number(places[0].lon), label:places[0].display_name};
}

function updateMap(from, to) {
  if (!map) {
    map = L.map("map").setView([from.lat, from.lon], 10);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom:19, attribution:"© OpenStreetMap"
    }).addTo(map);
  }
  pins.forEach(pin => map.removeLayer(pin));
  pins = [
    L.marker([from.lat, from.lon]).addTo(map).bindPopup("Start"),
    L.marker([to.lat, to.lon]).addTo(map).bindPopup("Ziel")
  ];
  map.fitBounds([[from.lat,from.lon],[to.lat,to.lon]], {padding:[25,25]});
}

/*
 * Minimal MOTIS v6 request:
 * only documented parameters are sent. Optional filters that previously
 * caused avoidable HTTP 400 responses are deliberately omitted.
 */
async function searchPublicTransport(from, to) {
  const params = new URLSearchParams();
  params.set("fromPlace", `${from.lat},${from.lon}`);
  params.set("toPlace", `${to.lat},${to.lon}`);
  params.set("time", localISODateTime());
  params.set("arriveBy", $("when").value);
  params.set("maxTransfers", $("transfers").value);
  // transitModes defaults to TRANSIT in MOTIS; leave it out to avoid
  // accidental invalid mode filters and let the server include all transit.
  params.set("timetableView", "true");
  params.set("numItineraries", "5");
  params.set("maxItineraries", "6");

  const endpoint = `https://api.transitous.org/api/v6/plan?${params.toString()}`;
  let response;
  try {
    response = await fetch(endpoint, {method:"GET", headers:{Accept:"application/json"}});
  } catch (error) {
    throw new Error("Fahrplandienst ist nicht erreichbar oder der Browser blockiert die Verbindung. Bitte später erneut versuchen.");
  }

  const raw = await response.text();
  if (!response.ok) {
    let detail = raw;
    try {
      const parsed = JSON.parse(raw);
      detail = parsed.message || parsed.error || raw;
    } catch {}
    throw new Error(`Fahrplandienst antwortet mit HTTP ${response.status}. ${String(detail).slice(0,220)}`);
  }

  let data;
  try { data = JSON.parse(raw); }
  catch { throw new Error("Der Fahrplandienst hat keine gültige JSON-Antwort geliefert."); }

  const itineraries = Array.isArray(data.itineraries) ? data.itineraries : [];
  if (itineraries.length === 0) {
    addResult("Bus & Bahn", "Für diese Strecke und Uhrzeit wurden keine Verbindungen gefunden.");
    return;
  }

  itineraries.slice(0, 6).forEach((journey, index) => {
    const legs = Array.isArray(journey.legs) ? journey.legs : [];
    const start = journey.startTime ?? journey.start_time ?? legs[0]?.startTime;
    const end = journey.endTime ?? journey.end_time ?? legs[legs.length - 1]?.endTime;
    const duration = journey.duration ?? (start && end ? (new Date(end) - new Date(start)) / 1000 : 0);
    const transferCount = journey.transfers ?? journey.numberOfTransfers ?? "—";
    const details = legs.map(leg => {
      const mode = leg.mode || leg.transitMode || leg.route?.mode || "Verbindung";
      const fromName = leg.from?.name || leg.origin?.name || "Start";
      const toName = leg.to?.name || leg.destination?.name || "Ziel";
      const routeName = leg.route?.displayName || leg.route?.shortName || leg.trip?.route?.displayName || "";
      return `${mode}${routeName ? " " + routeName : ""}: ${fromName} → ${toName} · ${formatTime(leg.startTime)}–${formatTime(leg.endTime)}`;
    });
    addResult(
      `ÖPNV-Verbindung ${index + 1}`,
      `${formatTime(start)} – ${formatTime(end)} · ${formatDuration(duration)} · ${transferCount} Umstiege`,
      details
    );
  });
}

async function searchStreet(from, to, mode) {
  const costing = {walk:"pedestrian", bike:"bicycle", ebike:"bicycle", car:"auto"}[mode];
  const body = {
    locations:[{lat:from.lat,lon:from.lon},{lat:to.lat,lon:to.lon}],
    costing, units:"kilometers", language:"de-DE"
  };
  if (mode === "ebike") body.costing_options = {bicycle:{cycling_speed:20}};
  const url = "https://valhalla1.openstreetmap.de/route?json=" + encodeURIComponent(JSON.stringify(body));
  let response;
  try { response = await fetch(url); }
  catch { throw new Error(`${mode}: Routenserver nicht erreichbar.`); }
  if (!response.ok) throw new Error(`${mode}: Routenserver HTTP ${response.status}.`);
  const data = await response.json();
  const trip = data.trip;
  if (!trip?.summary) throw new Error(`${mode}: Für diese Strecke wurde keine Route geliefert.`);
  const labels = {walk:"Zu Fuß", bike:"Fahrrad", ebike:"E‑Bike (Näherung)", car:"Auto"};
  const instructions = (trip.legs || []).flatMap(leg =>
    (leg.maneuvers || []).slice(0, 10).map(item => item.instruction || "Weiterfahren")
  );
  addResult(labels[mode], `${Number(trip.summary.length).toFixed(1)} km · ${formatDuration(trip.summary.time)}`, instructions);
}

async function runSearch() {
  $("search").disabled = true;
  $("results").replaceChildren();
  try {
    const fromText = $("from").value.trim();
    const toText = $("to").value.trim();
    const modes = [...document.querySelectorAll('#modes input:checked')].map(input => input.value);
    if (!fromText || !toText) throw new Error("Bitte Start und Ziel eingeben.");
    if (!modes.length) throw new Error("Bitte mindestens ein Verkehrsmittel auswählen.");
    if (!$("date").value || !$("time").value) throw new Error("Bitte Datum und Uhrzeit auswählen.");

    setStatus("Suche Start und Ziel …");
    const [from, to] = await Promise.all([geocode(fromText), geocode(toText)]);
    updateMap(from, to);

    setStatus("Frage die ausgewählten Routendienste ab …");
    const tasks = [];
    if (modes.includes("transit")) tasks.push(searchPublicTransport(from, to));
    for (const mode of modes.filter(value => ["walk","bike","ebike","car"].includes(value))) {
      tasks.push(searchStreet(from, to, mode));
    }
    const settled = await Promise.allSettled(tasks);
    const errors = settled.filter(item => item.status === "rejected")
      .map(item => item.reason?.message || "Unbekannter Fehler");
    if (errors.length) setStatus("Nicht alle Abfragen waren erfolgreich: " + errors.join(" | "));
    else if (!$("results").children.length) setStatus("Keine Route gefunden.");
    else setStatus("Suche abgeschlossen.");
  } catch (error) {
    setStatus(error?.message || "Unbekannter Fehler.");
  } finally {
    $("search").disabled = false;
  }
}

const now = new Date();
$("date").value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
$("time").value = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
$("search").addEventListener("click", runSearch);

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
