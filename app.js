const $ = (id) => document.getElementById(id);
const form = $("searchForm");
const statusBox = $("status");
const resultsBox = $("results");
const dateInput = $("date");
const timeInput = $("time");

const now = new Date();
dateInput.value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
timeInput.value = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;

function say(message, error=false) {
  statusBox.innerHTML = `<p class="${error ? "error" : ""}">${message}</p>`;
}
function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function geocode(place) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({q: place, format:"jsonv2", limit:"1", countrycodes:"de"}).toString();
  const response = await fetch(url);
  if (!response.ok) throw new Error("Der Ortsdienst antwortet gerade nicht.");
  const found = await response.json();
  if (!found.length) throw new Error(`Ort nicht gefunden: ${place}`);
  return {lat: Number(found[0].lat), lon: Number(found[0].lon), name: found[0].display_name};
}
function timeText(value) {
  if (value == null) return "—";
  const d = new Date(Number(value));
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});
}
function renderJourneys(data) {
  const journeys = data.itineraries || data.journeys || [];
  if (!journeys.length) {
    say("Es wurden keine Verbindungen zurückgegeben. Bitte probiere andere Orte oder eine andere Uhrzeit.", true);
    return;
  }
  resultsBox.innerHTML = journeys.slice(0,6).map((journey, i) => {
    const legs = journey.legs || journey.sections || [];
    const start = journey.startTime ?? journey.start_time;
    const end = journey.endTime ?? journey.end_time;
    const duration = journey.duration;
    const transfers = journey.transfers;
    const summary = [
      start != null && end != null ? `${timeText(start)} – ${timeText(end)}` : "",
      duration != null ? `${Math.round(Number(duration)/60)} Min.` : "",
      transfers != null ? `${transfers} Umstiege` : ""
    ].filter(Boolean).join(" · ");
    const legHtml = legs.map(leg => {
      const from = leg.from?.name || leg.origin?.name || leg.from || "Start";
      const to = leg.to?.name || leg.destination?.name || leg.to || "Ziel";
      const mode = leg.mode || leg.transportMode || leg.route?.mode || "Verbindung";
      const line = leg.route?.shortName || leg.route?.name || leg.displayName || "";
      const dep = leg.startTime ?? leg.departureTime;
      const arr = leg.endTime ?? leg.arrivalTime;
      return `<div class="leg"><strong>${safe(String(mode).replaceAll("_"," "))} ${safe(line)}</strong><div>${safe(from)} → ${safe(to)}</div><div class="muted">${dep ? timeText(dep) : ""}${arr ? " – "+timeText(arr) : ""}</div></div>`;
    }).join("");
    return `<article class="journey"><span class="pill">Verbindung ${i+1}</span><h2>${safe(summary || "Fahrtdetails")}</h2>${legHtml || "<p class='muted'>Für diese Verbindung liegen keine Abschnittsdetails vor.</p>"}</article>`;
  }).join("");
  say(`${journeys.length} Verbindung(en) gefunden. Bitte prüfe die Angaben vor Fahrtantritt beim Verkehrsunternehmen.`);
}
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  resultsBox.innerHTML = "";
  const button = $("submit");
  button.disabled = true;
  say("Ich suche Start und Ziel …");
  try {
    const fromName = $("from").value.trim();
    const toName = $("to").value.trim();
    const [from, to] = await Promise.all([geocode(fromName), geocode(toName)]);
    const modes = [...document.querySelectorAll('input[name="mode"]:checked')].map(el => el.value);
    if (!modes.length) throw new Error("Bitte wähle mindestens ein Verkehrsmittel aus.");
    const params = new URLSearchParams({
      fromPlace: `${from.lat},${from.lon}`,
      toPlace: `${to.lat},${to.lon}`,
      date: dateInput.value,
      time: timeInput.value,
      arriveBy: $("when").value,
      transitModes: modes.join(","),
      preTransitModes: "WALK",
      postTransitModes: "WALK",
      numItineraries: "5",
      withFares: "true"
    });
    say("Echte Fahrplandaten werden abgefragt …");
    const response = await fetch(`https://api.transitous.org/api/v6/plan?${params}`);
    if (!response.ok) {
      const detail = await response.text().catch(()=> "");
      throw new Error(`Der Fahrplandienst meldet einen Fehler (${response.status}). ${detail.slice(0,180)}`);
    }
    const data = await response.json();
    renderJourneys(data);
  } catch (error) {
    say(safe(error.message || "Die Suche hat nicht funktioniert. Bitte später erneut versuchen."), true);
  } finally {
    button.disabled = false;
  }
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}
