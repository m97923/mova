# MOVA – Alle Wege. Eine App.

## Dateien
Alle sechs Dateien liegen direkt im Stammordner des GitHub-Repositories.

## Veröffentlichen
GitHub → Repository → Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.

## Aktueller Funktionsumfang
- Ortsnamensuche über OpenStreetMap Nominatim
- Öffentliche Fahrplanauskunft Bus/Bahn über die MOTIS-2-API von Transitous
- Abfahrts- oder Ankunftszeit
- Auswahl unterstützter ÖPNV-Verkehrsmittel
- Fahrpreisangaben werden angefragt, sofern die Datenquelle sie liefert

## Grenzen
Die Verfügbarkeit und Vollständigkeit der Daten ist regional unterschiedlich. Transitous ist ein Community-Dienst für freie, nicht-kommerzielle Open-Source-Projekte und arbeitet ohne Verfügbarkeitsgarantie. Bitte die Nutzungs- und Quellenhinweise beachten: https://transitous.org/api/ und https://transitous.org/sources/

Diese Version enthält noch keine eigenständige Routenberechnung für Fahrrad, E-Bike, Auto oder Fußwege. Ticketpreise sind nicht überall verfügbar. Die App darf keine Verbindung erfinden, wenn der Dienst keine Daten liefert.
