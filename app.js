const $ = id => document.getElementById(id);
const form = $("searchForm"), statusBox = $("status"), resultsBox = $("results");
let map, routeLayer, markers;
const now = new Date();
$("date").value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
$("time").value = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;

function status(message, error=false){statusBox.innerHTML=`<p class="${error?"error":""}">${message}</p>`;}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function geocode(q){
  const u=new URL("https://nominatim.openstreetmap.org/search");
  u.search=new URLSearchParams({q,format:"jsonv2",limit:"1",countrycodes:"de"}).toString();
  const r=await fetch(u); if(!r.ok) throw Error("Die Ortssuche ist gerade nicht erreichbar.");
  const a=await r.json(); if(!a.length) throw Error("Ort nicht gefunden: "+q);
  return {lat:+a[0].lat,lon:+a[0].lon,label:a[0].display_name};
}
function initMap(){
  if(map || !window.L) return;
  map=L.map("map").setView([51.1657,10.4515],6);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(map);
  routeLayer=L.layerGroup().addTo(map); markers=L.layerGroup().addTo(map);
}
function showLine(coords, from, to){
  initMap(); if(!map) return;
  routeLayer.clearLayers(); markers.clearLayers();
  const latlngs=coords.map(p=>[p[1],p[0]]);
  L.polyline(latlngs,{color:"#25c995",weight:5}).addTo(routeLayer);
  L.marker([from.lat,from.lon]).addTo(markers).bindPopup("Start");
  L.marker([to.lat,to.lon]).addTo(markers).bindPopup("Ziel");
  map.fitBounds(L.latLngBounds(latlngs).pad(.15));
}
function selectedModes(){return [...document.querySelectorAll('input[name="mode"]:checked')].map(x=>x.value);}
const transitMap={BUS:"BUS",REGIONAL_RAIL:"RAIL",RAIL:"RAIL",SUBURBAN:"RAIL",SUBWAY:"RAIL",TRAM:"TRAM"};
const routeModes={
  BICYCLE:{costing:"bicycle",label:"Fahrrad"},
  E_BIKE:{costing:"bicycle",label:"E-Bike (Fahrradroute, geschätzte Fahrzeit)"},
  E_SCOOTER:{costing:"motor_scooter",label:"E-Scooter (sofern vom Routenserver unterstützt)"},
  CAR:{costing:"auto",label:"Auto"},
  WALK:{costing:"pedestrian",label:"Zu Fuß"}
};
function formatDuration(seconds){const m=Math.round(seconds/60);return m>=60?`${Math.floor(m/60)} Std. ${m%60} Min.`:`${m} Min.`;}
async function roadRoute(mode,from,to,priority){
  const cfg=routeModes[mode];
  const costing_options={};
  if(mode==="E_BIKE") costing_options.bicycle={cycling_speed:20,use_hills:0.2};
  if(mode==="BICYCLE") costing_options.bicycle={cycling_speed:16};
  const body={
    locations:[{lat:from.lat,lon:from.lon},{lat:to.lat,lon:to.lon}],
    costing:cfg.costing,
    costing_options,
    units:"kilometers",
    directions_options:{units:"kilometers",language:"de-DE"}
  };
  if(priority==="shortest" && cfg.costing==="auto") body.costing_options.auto={shortest:true};
  const response=await fetch("https://valhalla1.openstreetmap.de/route",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!response.ok) throw Error(`Routenserver antwortet nicht (${response.status}).`);
  const data=await response.json();
  if(data.error) throw Error(data.error);
  const trip=data.trip, summary=trip.summary||{};
  const shape=trip.legs?.[0]?.shape;
  if(!shape) throw Error("Der Routenserver hat keine Streckenlinie geliefert.");
  return {label:cfg.label,distance:summary.length,duration:summary.time,shape,raw:data};
}
function decodePolyline6(str){
  let index=0,lat=0,lng=0,coords=[];
  while(index<str.length){
    let b,shift=0,result=0;
    do{b=str.charCodeAt(index++)-63;result|=(b&0x1f)<<shift;shift+=5;}while(b>=0x20);
    const dlat=(result&1)?~(result>>1):(result>>1);lat+=dlat;
    shift=0;result=0;
    do{b=str.charCodeAt(index++)-63;result|=(b&0x1f)<<shift;shift+=5;}while(b>=0x20);
    const dlng=(result&1)?~(result>>1):(result>>1);lng+=dlng;
    coords.push([lng/1e6,lat/1e6]);
  }
  return coords;
}
async function transitRoute(modes,from,to){
  const date=$("date").value,time=$("time").value;
  const transit=[...new Set(modes.map(m=>transitMap[m]).filter(Boolean))];
  const params=new URLSearchParams({
    fromPlace:`${from.lat},${from.lon}`,toPlace:`${to.lat},${to.lon}`,
    date,time,arriveBy:$("when").value,transitModes:transit.join(","),
    preTransitModes:"WALK",postTransitModes:"WALK",numItineraries:"5",withFares:"true"
  });
  const r=await fetch(`https://api.transitous.org/api/v6/plan?${params}`);
  if(!r.ok) throw Error(`Fahrplandienst antwortet nicht (${r.status}).`);
  return await r.json();
}
function renderTransit(data){
  const list=data.itineraries||data.journeys||[];
  if(!list.length){resultsBox.insertAdjacentHTML("beforeend",`<article class="route"><h2>Bus & Bahn</h2><p>Keine Verbindung für diese Suche gefunden.</p></article>`);return;}
  list.slice(0,5).forEach((j,i)=>{
    const legs=j.legs||j.sections||[];
    const mins=j.duration!=null?formatDuration(j.duration):"Dauer nicht angegeben";
    const transfers=j.transfers!=null?`${j.transfers} Umstiege`:"";
    const parts=legs.map(l=>{
      const a=l.from?.name||l.origin?.name||"Start",b=l.to?.name||l.destination?.name||"Ziel";
      const mode=l.mode||l.transportMode||"Verkehrsmittel",line=l.route?.shortName||l.route?.name||"";
      return `<div class="leg"><strong>${esc(mode)} ${esc(line)}</strong><div>${esc(a)} → ${esc(b)}</div></div>`;
    }).join("");
    resultsBox.insertAdjacentHTML("beforeend",`<article class="route"><span class="pill">ÖPNV · Verbindung ${i+1}</span><h2>${esc(mins)}</h2><p class="meta">${esc(transfers)}</p>${parts}<p class="note">Fahrpreise werden nur angezeigt, wenn die Datenquelle sie bereitstellt.</p></article>`);
  });
}
form.addEventListener("submit",async e=>{
  e.preventDefault(); resultsBox.innerHTML="";
  const button=$("submit");button.disabled=true;
  const modes=selectedModes();
  if(!modes.length){status("Bitte wähle mindestens ein Verkehrsmittel.",true);button.disabled=false;return;}
  try{
    status("Ich suche deine Orte …");
    const [from,to]=await Promise.all([geocode($("from").value.trim()),geocode($("to").value.trim())]);
    const transit=modes.filter(m=>transitMap[m]);
    const roads=modes.filter(m=>routeModes[m]);
    const tasks=[];
    if(transit.length) tasks.push((async()=>{status("Ich frage Bus- und Bahnfahrpläne ab …");try{renderTransit(await transitRoute(transit,from,to));}catch(err){resultsBox.insertAdjacentHTML("beforeend",`<article class="route"><h2>Bus & Bahn derzeit nicht verfügbar</h2><p class="error">${esc(err.message)}</p></article>`);}})());
    for(const mode of roads){
      tasks.push((async()=>{
        status(`Ich berechne: ${routeModes[mode].label} …`);
        try{
          const r=await roadRoute(mode,from,to,$("priority").value);
          const coords=decodePolyline6(r.shape);
          resultsBox.insertAdjacentHTML("beforeend",`<article class="route"><span class="pill">Routenberechnung</span><h2>${esc(r.label)}</h2><p class="meta">${formatDuration(r.duration)} · ${Number(r.distance).toFixed(1)} km</p><p class="note">Geschätzte Routenzeit; tatsächliche Bedingungen können abweichen.</p></article>`);
          showLine(coords,from,to);
        }catch(err){
          resultsBox.insertAdjacentHTML("beforeend",`<article class="route"><h2>${esc(routeModes[mode].label)}</h2><p class="error">Für dieses Verkehrsmittel konnte gerade keine Route berechnet werden: ${esc(err.message)}</p></article>`);
        }
      })());
    }
    await Promise.all(tasks);
    if(!transit.length&&!roads.length) status("Für diese Auswahl ist keine Route verfügbar.",true);
    else status("Suche abgeschlossen. Prüfe bitte die Route und die örtlichen Verkehrsregeln.");
    if(!resultsBox.children.length) status("Es wurden keine Routen geliefert. Bitte versuche es später erneut.",true);
  }catch(err){status(esc(err.message||"Die Suche ist fehlgeschlagen."),true);}
  finally{button.disabled=false;}
});
window.addEventListener("load",()=>{initMap();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});});
