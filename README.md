# MOVA – Alle Wege. Eine App.

## Installation
Alle sechs Dateien direkt in den Stammordner deines GitHub-Repositories hochladen und bestehende Dateien ersetzen. GitHub Pages: Settings → Pages → Deploy from a branch → main → /(root) → Save.

## Eingebaute Verkehrsmittel
- Bus, Regionalzug, Fernzug/ICE, S-Bahn, U-Bahn, Straßenbahn: Abfrage über Transitous / MOTIS.
- Fahrrad, E-Bike, E-Scooter (sofern der Server das Profil unterstützt), Auto und zu Fuß: Routenabfrage über Valhalla.
- Karte: Leaflet mit OpenStreetMap-Kartenkacheln.

## Wichtige Einschränkungen
Dies ist eine Frontend-Prototyp-Version mit öffentlichen Community-Diensten. Verfügbarkeit, Datenabdeckung und CORS-Unterstützung sind nicht garantiert. Die Zuordnung der ÖPNV-Modi wird vom Datenanbieter begrenzt; manche Unterarten (z. B. Regional- und Fernzug) können im Datenfeed nicht zuverlässig getrennt werden.
E-Bike wird als Fahrradroute mit angepasster Geschwindigkeit angenähert. E-Scooter wird mit dem Valhalla-Profil `motor_scooter` angefragt; falls der öffentliche Server dieses Profil nicht unterstützt, erscheint eine Fehlermeldung. Das ist keine Prüfung der rechtlichen Zulässigkeit jeder Straße. Keine Mietfahrzeuge werden vermittelt.
Ticketpreise, Echtzeitdaten und Verkehrslage sind nicht flächendeckend verfügbar. Routen und Zeiten sind vor der Fahrt beim Verkehrsunternehmen bzw. anhand der Beschilderung zu prüfen.

Dienste:
- Transitous API: https://transitous.org/api/ und https://transitous.org/sources/
- Valhalla: https://valhalla.github.io/valhalla/api/turn-by-turn/api-reference/
- OpenStreetMap: https://www.openstreetmap.org/copyright
- Leaflet: https://leafletjs.com/

Transitous ist für freie, nicht-kommerzielle Open-Source-Projekte vorgesehen. Vor einer öffentlichen oder kommerziellen Nutzung die jeweiligen Nutzungsbedingungen und Lizenzhinweise prüfen.
