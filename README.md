# MOVA – Alle Wege. Eine App.

## Installation auf GitHub Pages
Alle 8 Dateien aus diesem Paket in den Hauptordner des Repositorys hochladen und gleichnamige Dateien ersetzen. Danach den Commit bestätigen und die GitHub-Pages-Adresse öffnen.

## Dateien
- index.html
- style.css
- app.js
- manifest.json
- sw.js
- icon-192.png
- icon-512.png
- README.md

## Fahrplansuche
Die ÖPNV-Abfrage nutzt `https://api.transitous.org/api/v6/plan` (MOTIS v6). Die Anfrage wurde auf die minimalen dokumentierten Parameter reduziert: `fromPlace`, `toPlace`, `time`, `arriveBy`, `maxTransfers` sowie die dokumentierten Optionen `timetableView`, `numItineraries` und `maxItineraries`. `transitModes` wird weggelassen, da MOTIS standardmäßig `TRANSIT` verwendet.

## Weitere Routen
Fuß-, Fahrrad-, angenäherte E-Bike- und Auto-Routen werden über Valhalla angefragt. Ortsuche über OpenStreetMap Nominatim.

## Ehrliche Einschränkungen
JavaScript-Syntax und ZIP-Integrität wurden geprüft. Ein vollständiger Live-Test über GitHub Pages im Browser war hier nicht möglich. Externe Dienste können ausfallen, Anfragen begrenzen oder regionale Lücken haben. Fahrpreise/Deutschlandticket werden nicht berechnet. E-Bike ist nur eine Näherung mit Fahrradprofil. Regional- und Fernzüge werden nicht zuverlässig getrennt. Keine E-Scooter-Mietvermittlung.

Transitous ist ein Community-Dienst mit Best-Effort-Verfügbarkeit. Bitte Nutzungsrichtlinien und Quellenhinweise beachten: https://transitous.org/sources/
