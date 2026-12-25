const $ = id => document.getElementById(id);
let map, pins = [];

function status(text){ $("status").textContent = text; }
function isoLocal(){
  const [y,m,d] = $("date").value.split("-").map(Number);
  const [h,min] = $("time").value.split(":").map(Number);
  return new Date(y,m-1,d,h,min,0).toISOString();
}
function clock(value){
  if(!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});
}
function duration(sec){
  const n = Math.round(Number(sec || 0)/60);
  return n < 60 ? `${n} Min.` : `${Math.floor(n/60)} Std. ${n%60} Min.`;
}
function result(title,summary,steps=[]){
  const box=document.createElement("article"); box.className="route";
  const h=document.createElement("h3"); h.textContent=title;
  const meta=document.createElement("div"); meta.className="meta"; meta.textContent=summary;
  box.append(h,meta);
  steps.forEach(text=>{const row=document.createElement("div");row.className="leg";row.textContent=text;box.append(row);});
  $("results").append(box);
}
async function geocode(text){
  const url=new URL("https://nominatim.openstreetmap.org/search");
  url.search=new URLSearchParams({q:text,format:"jsonv2",limit:"1"});
  const r=await fetch(url,{headers:{Accept:"application/json"}});
  if(!r.ok) throw new Error(`Ortsuche: HTTP ${r.status}`);
  const list=await r.json();
  if(!list.length) throw new Error(`Ort nicht gefunden: ${text}`);
  return {lat:Number(list[0].lat),lon:Number(list[0].lon)};
}
function drawMap(a,b){
  if(!map){map=L.map("map").setView([a.lat,a.lon],11);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(map);}
  pins.forEach(p=>map.removeLayer(p));
  pins=[L.marker([a.lat,a.lon]).addTo(map).bindPopup("Start"),L.marker([b.lat,b.lon]).addTo(map).bindPopup("Ziel")];
  map.fitBounds([[a.lat,a.lon],[b.lat,b.lon]],{padding:[25,25]});
}
async function transit(a,b){
  const q=new URLSearchParams({
    fromPlace:`${a.lat},${a.lon}`,toPlace:`${b.lat},${b.lon}`,
    time:isoLocal(),arriveBy:$("when").value==="arrive"?"true":"false",
    maxTransfers:$("transfers").value,transitModes:"TRANSIT",directModes:"WALK",
    timetableView:"true",numItineraries:"6",maxItineraries:"6",
    detailedLegs:"true",detailedTransfers:"true",language:"de"
  });
  const r=await fetch(`https://api.transitous.org/api/v6/plan?${q}`);
  if(!r.ok){const msg=(await r.text()).slice(0,350);throw new Error(`Fahrplandienst HTTP ${r.status}${msg?": "+msg:""}`);}
  const data=await r.json(), trips=Array.isArray(data.itineraries)?data.itineraries:[];
  if(!trips.length){result("Bus & Bahn","Keine Verbindung gefunden.");return;}
  trips.slice(0,6).forEach((trip,i)=>{
    const legs=Array.isArray(trip.legs)?trip.legs:[];
    const steps=legs.map(leg=>{
      const mode=leg.mode||leg.transitMode||"Weg";
      const from=leg.from?.name||"Start",to=leg.to?.name||"Ziel";
      const route=leg.route?.displayName||leg.route?.shortName||"";
      return `${mode}${route?" "+route:""}: ${from} → ${to} (${clock(leg.startTime)}–${clock(leg.endTime)})`;
    });
    result(`ÖPNV-Verbindung ${i+1}`,`${clock(trip.startTime)} – ${clock(trip.endTime)} · ${duration(trip.duration)} · ${trip.transfers??"—"} Umstiege`,steps);
  });
}
async function street(a,b,mode){
  const costing={walk:"pedestrian",bike:"bicycle",ebike:"bicycle",car:"auto"}[mode];
  const body={locations:[{lat:a.lat,lon:a.lon},{lat:b.lat,lon:b.lon}],costing,units:"kilometers",language:"de-DE"};
  if(mode==="ebike") body.costing_options={bicycle:{cycling_speed:20}};
  const url="https://valhalla1.openstreetmap.de/route?json="+encodeURIComponent(JSON.stringify(body));
  const r=await fetch(url); if(!r.ok) throw new Error(`${mode}: Routenserver HTTP ${r.status}`);
  const data=await r.json(),trip=data.trip;
  if(!trip?.summary) throw new Error(`${mode}: Keine Route erhalten.`);
  const names={walk:"Zu Fuß",bike:"Fahrrad",ebike:"E‑Bike (Näherung)",car:"Auto"};
  const steps=(trip.legs||[]).flatMap(leg=>(leg.maneuvers||[]).slice(0,8).map(x=>x.instruction||"Weiterfahren"));
  result(names[mode],`${Number(trip.summary.length).toFixed(1)} km · ${duration(trip.summary.time)}`,steps);
}
async function search(){
  $("search").disabled=true;$("results").replaceChildren();
  try{
    const fromText=$("from").value.trim(),toText=$("to").value.trim();
    const modes=[...document.querySelectorAll('#modes input:checked')].map(x=>x.value);
    if(!fromText||!toText) throw new Error("Bitte Start und Ziel eingeben.");
    if(!modes.length) throw new Error("Bitte Verkehrsmittel auswählen.");
    if(!$("date").value||!$("time").value) throw new Error("Bitte Datum und Uhrzeit auswählen.");
    status("Suche Orte …");
    const [a,b]=await Promise.all([geocode(fromText),geocode(toText)]);
    drawMap(a,b);status("Suche Routen …");
    const jobs=[];
    if(modes.includes("transit")) jobs.push(transit(a,b));
    for(const mode of modes.filter(x=>["walk","bike","ebike","car"].includes(x))) jobs.push(street(a,b,mode));
    const done=await Promise.allSettled(jobs);
    const errors=done.filter(x=>x.status==="rejected").map(x=>x.reason?.message||"Unbekannter Fehler");
    if(errors.length) status("Einige Abfragen fehlgeschlagen: "+errors.join(" | "));
    else if(!$("results").children.length) status("Keine Route gefunden.");
    else status("Suche abgeschlossen.");
  }catch(e){status(e.message||"Unbekannter Fehler.");}
  finally{$("search").disabled=false;}
}
const now=new Date();
$("date").value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
$("time").value=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
$("search").addEventListener("click",search);
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
