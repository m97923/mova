# MOVA – neue Integrationsversion

## Einbau bei GitHub
1. ZIP entpacken.
2. In deinem GitHub-Repository die sechs Dateien im Hauptordner öffnen.
3. Die gleichnamigen Dateien durch die Dateien aus diesem Ordner ersetzen.
4. Bei jeder Datei: **Add file → Upload files** oder im Datei-Editor den Inhalt ersetzen.
5. Commit changes drücken. GitHub Pages veröffentlicht anschließend die Änderung.

## Was diese Version tatsächlich anfragt
- ÖPNV: Transitous/MOTIS API v6 (`https://api.transitous.org/api/v6/plan`) mit auswählbaren Kategorien BUS, RAIL, SUBURBAN, SUBWAY und TRAM.
- Fußweg, Fahrrad, E-Bike-Näherung und Auto: Valhalla öffentliche Demo-Instanz.
- Ortsuche: Nominatim.
- Karte: Leaflet/OpenStreetMap.

## Ehrliche Einschränkungen
- Diese Dateien wurden syntaktisch vorbereitet, aber die Live-Dienste konnten hier nicht Ende-zu-Ende getestet werden.
- MOTIS kann Fern- und Regionalbahn im Modus RAIL gruppieren. Es kann nicht garantieren, dass ICE und Regionalzug überall separat filterbar sind.
- E-Bike ist hier eine angepasste Fahrrad-Routenberechnung, kein spezielles E-Bike-Profil.
- E-Scooter wird bewusst nicht als funktionierend ausgegeben. Valhallas `motor_scooter` bedeutet Moped/motorisierten Roller und ist nicht gleich E-Tretroller.
- Öffentliche Demo-Server können begrenzen, ausfallen oder ihre Nutzungsvorgaben ändern. Transitous ist laut eigener Richtlinie nur für Open-Source-, nicht-kommerzielle, ressourcenschonende Nutzung gedacht. Sichtbare Quellen-/Attributionshinweise sind eingebaut.
- Keine verlässlichen Ticketpreise, Deutschlandticket-Erkennung oder Garantie auf Echtzeitdaten.

## Quellen
- Transitous API: https://transitous.org/api/
- MOTIS OpenAPI: https://github.com/motis-project/motis/blob/master/openapi.yaml
- Valhalla Route API: https://valhalla.github.io/valhalla/api/route/
- Nominatim Usage Policy: https://operations.osmfoundation.org/policies/nominatim/
- Leaflet: https://leafletjs.com/
