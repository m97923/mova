const button=document.getElementById("search");
button.addEventListener("click",()=>{
 const start=document.getElementById("start").value.trim();
 const destination=document.getElementById("destination").value.trim();
 const modes=[...document.querySelectorAll('#modes input:checked')].map(x=>x.value);
 const tickets=[...document.querySelectorAll('.tickets input:checked')].map(x=>x.value);
 const priority=document.querySelector('input[name="priority"]:checked')?.value||"";
 const when=document.querySelector('input[name="when"]:checked')?.value||"Abfahrt";
 const result=document.getElementById("result");
 if(!start||!destination){result.hidden=false;result.textContent="Bitte gib einen Start und ein Ziel ein.";return}
 if(!modes.length){result.hidden=false;result.textContent="Bitte wähle mindestens ein Verkehrsmittel aus.";return}
 result.hidden=false;
 result.innerHTML="<strong>Deine Auswahl für MOVA</strong><br>"+start+" → "+destination+"<br>"+when+" · "+(document.getElementById("date").value||"Datum offen")+" · "+(document.getElementById("time").value||"Uhrzeit offen")+"<br><strong>Verkehrsmittel:</strong> "+modes.join(", ")+"<br><strong>Priorität:</strong> "+priority+"<br><strong>Vorhandene Tickets:</strong> "+(tickets.join(", ")||"Keine angegeben")+"<br><br>Das ist bisher nur deine Auswahl. Echte Routen werden erst angezeigt, wenn Fahrplan- und Routingdienste angeschlossen sind.";
});
