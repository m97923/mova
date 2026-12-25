const $ = id => document.getElementById(id);
const modeDefs = [
  ["bus","Bus","transit"],["regional","Regionalzug","transit"],["long","Fernzug / ICE","transit"],
  ["s","S-Bahn","transit"],["u","U-Bahn","transit"],["tram","Straßenbahn","transit"],
  ["bike","Fahrrad","street"],["ebike","E-Bike (Näherung)","street"],["car","Auto","street"],
  ["walk","Zu Fuß","street"],["scooter","E-Scooter (experimentell)","street"]
];
$("modes").innerHTML = modeDefs.map((m,i)=>`<label class="mode"><input type="checkbox" value="${m[0]}" ${i<6?"checked":""}>${m[1]}</label>`).join("");
const now = new Date();
$("date").value = now.toISOString().slice(0,10);
$("time").value = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
let map, markers=[];
function setStatus(t){$("status").textContent=t}
function selected(){return [...document.querySelectorAll("#modes input:checked")].map(x=>x.value)}
async function geocode(q){
  const u=new URL("https://nominatim.openstreetmap.org/search");
  u.search=new URLSearchParams({q,format:"jsonv2",limit:"1"});
  const r=await fetch(u,{headers:{"Accept":"application/json"}});
  if(!r.ok) throw new Error("Ortsuche nicht erreichbar ("+r.status+")");
  const a=await r.json(); if(!a.length) throw new Error("Ort nicht gefunden: "+q);
  return {lat:Number(a[0].lat),lon:Number(a[0].lon),name:a[0].display_name};
}
function initMap(a,b){
  if(!map){map=L.map("map").setView([a.lat,a.lon],11);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(map);}
  markers.forEach(m=>map.removeLayer(m)); markers=[L.marker([a.lat,a.lon]).addTo(map).bindPopup("Start"),L.marker([b.lat,b.lon]).addTo(map).bindPopup("Ziel")];
  map.fitBounds([[a.lat,a.lon],[b.lat,b.lon]],{padding:[30,30]});
}
function fmtDuration(sec){let m=Math.round((sec||0)/60);return m<60?`${m} Min.`:`${Math.floor(m/60)} Std. ${m%60} Min.`}
function fmtTime(v){if(!v)return "—";const d=new Date(v);return isNaN(d)?"—":d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}
function renderRoute(title,summary,legs){
  const div=document.createElement("article");div.className="route";
  const h=document.createElement("h3");h.textContent=title;div.append(h);
  const p=document.createElement("div");p.className="meta";p.textContent=summary;div.append(p);
  const ls=document.createElement("div");ls.className="legs";
  (legs||[]).forEach(l=>{const x=document.createElement("div");x.className="leg";x.textContent=l;ls.append(x)});
  div.append(ls);$("results").append(div);
}
async function transit(a,b,selectedModes){
  const transitSelected=selectedModes.filter(x=>["bus","regional","long","s","u","tram"].includes(x));
  if(!transitSelected.length)return;
  // MOTIS/Transitous modes use public-transport categories. Rail subtypes may be grouped by source.
  const allowed=new Set();
  if(transitSelected.includes("bus"))allowed.add("BUS");
  if(transitSelected.some(x=>["regional","long"].includes(x)))allowed.add("RAIL");
  if(transitSelected.includes("s"))allowed.add("SUBURBAN");
  if(transitSelected.includes("u"))allowed.add("SUBWAY");
  if(transitSelected.includes("tram"))allowed.add("TRAM");
  const dt=new Date(`${$("date").value}T${$("time").value}:00`);
  const params=new URLSearchParams({
    fromPlace:`${a.lat},${a.lon}`,toPlace:`${b.lat},${b.lon}`,
    time:dt.toISOString(),arriveBy:$("when").value==="arrive"?"true":"false",
    maxTransfers:$("transfers").value,transitModes:[...allowed].join(","),
    directModes:"WALK",detailedLegs:"true",timetableView:"true",maxItineraries:"6"
  });
  const url=`https://api.transitous.org/api/v6/plan?${params}`;
  const r=await fetch(url); if(!r.ok)throw new Error("Fahrplanserver meldet HTTP "+r.status);
  const data=await r.json();
  const journeys=data.itineraries||data.trips||data.connections||[];
  if(!journeys.length){renderRoute("ÖPNV","Für diese Auswahl wurden keine Verbindungen zurückgegeben.",[]);return;}
  journeys.slice(0,6).forEach((j,i)=>{
    const legs=j.legs||j.segments||[];
    const start=j.startTime||j.start_time||legs[0]?.startTime;
    const end=j.endTime||j.end_time||legs[legs.length-1]?.endTime;
    const dur=j.duration??(start&&end?(new Date(end)-new Date(start))/1000:0);
    const lines=legs.map(l=>`${l.mode||l.transitMode||"Verbindung"}: ${l.from?.name||l.origin?.name||"Start"} → ${l.to?.name||l.destination?.name||"Ziel"} · ${fmtTime(l.startTime)}–${fmtTime(l.endTime)}`);
    renderRoute(`ÖPNV-Verbindung ${i+1}`,`${fmtTime(start)} – ${fmtTime(end)} · ${fmtDuration(dur)} · ${j.transfers??"—"} Umstiege`,lines);
  });
}
async function street(a,b,mode){
  const profile={walk:"pedestrian",bike:"bicycle",ebike:"bicycle",car:"auto"}[mode];
  if(!profile)return;
  const body={locations:[{lat:a.lat,lon:a.lon},{lat:b.lat,lon:b.lon}],costing:profile,units:"kilometers",language:"de-DE"};
  if(mode==="ebike")body.costing_options={bicycle:{cycling_speed:20}};
  const url="https://valhalla1.openstreetmap.de/route?json="+encodeURIComponent(JSON.stringify(body));
  const r=await fetch(url);if(!r.ok)throw new Error(`${mode}: Routenserver HTTP ${r.status}`);
  const d=await r.json();const trip=d.trip;
  if(!trip?.summary)throw new Error(`${mode}: keine Route erhalten`);
  const s=trip.summary;
  const label={walk:"Zu Fuß",bike:"Fahrrad",ebike:"E-Bike (Fahrradprofil, angepasste Geschwindigkeit)",car:"Auto"}[mode];
  renderRoute(label,`${Number(s.length).toFixed(1)} km · ${fmtDuration(s.time)}`, (trip.legs||[]).flatMap(l=>(l.maneuvers||[]).slice(0,8).map(m=>m.instruction||"Weiterfahren")));
}
async function search(){
  $("search").disabled=true;$("results").innerHTML="";
  try{
    const modes=selected();if(!modes.length)throw new Error("Bitte mindestens ein Verkehrsmittel auswählen.");
    if(!$("from").value.trim()||!$("to").value.trim())throw new Error("Bitte Start und Ziel eingeben.");
    setStatus("Orte werden gesucht …");
    const [a,b]=await Promise.all([geocode($("from").value.trim()),geocode($("to").value.trim())]);initMap(a,b);
    setStatus("Routen werden bei den jeweiligen Diensten angefragt …");
    const jobs=[];
    if(modes.some(x=>["bus","regional","long","s","u","tram"].includes(x)))jobs.push(transit(a,b,modes));
    for(const m of modes.filter(x=>["walk","bike","ebike","car"].includes(x)))jobs.push(street(a,b,m));
    if(modes.includes("scooter"))renderRoute("E-Scooter","Noch nicht verfügbar: Ein geeignetes, rechtlich geprüftes Tretroller-Routenprofil ist nicht angebunden.",[]);
    const settled=await Promise.allSettled(jobs);
    const errors=settled.filter(x=>x.status==="rejected").map(x=>x.reason?.message||"Unbekannter Fehler");
    if(!$("results").children.length)setStatus(errors.length?errors.join(" · "):"Keine Route gefunden.");
    else setStatus(errors.length?`Einige Abfragen sind fehlgeschlagen: ${errors.join(" · ")}`:"Abfragen abgeschlossen. Ergebnisse hängen von Datenabdeckung und Serververfügbarkeit ab.");
  }catch(e){setStatus(e.message)}
  finally{$("search").disabled=false}
}
$("search").addEventListener("click",search);
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
