# MOVA – Alle Wege. Eine App.

## Upload
Alle Dateien aus diesem ZIP in den Hauptordner des GitHub-Repositorys hochladen und gleichnamige Dateien ersetzen:
index.html, style.css, app.js, manifest.json, sw.js, icon-192.png, icon-512.png.

## Veröffentlichen
GitHub-Repository → Settings → Pages → veröffentlichte Website öffnen.

## Funktionen
- Ortsuche via OpenStreetMap Nominatim
- Bus-/Bahn-Routen via Transitous / MOTIS API v6
- Fuß-, Fahrrad-, angenäherte E-Bike- und Auto-Routen via Valhalla
- Datum, Uhrzeit, Abfahrt/Ankunft und maximale Umstiege
- Karte mit Start und Ziel

## Grenzen
JavaScript-Syntax und ZIP-Integrität wurden geprüft; die Live-Abfragen wurden nicht vollständig Ende-zu-Ende getestet. Externe Dienste können ausfallen, Anfragen begrenzen oder regionale Lücken haben. Preise/Deutschlandticket werden nicht berechnet. E-Bike ist ein angepasstes Fahrradprofil. Regional- und Fernzüge sind nicht zuverlässig getrennt. Es gibt keine E-Scooter-Mietvermittlung.

Datenquellen: Transitous/MOTIS, OpenStreetMap Nominatim, Valhalla, Leaflet.
