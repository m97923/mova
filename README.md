# MOVA – Alle Wege. Eine App.

Dies ist der erste responsive Frontend-Prototyp von MOVA. Er enthält die Eingabemaske und eine PWA-Grundstruktur.

## Dateien
- `index.html`: App-Oberfläche
- `style.css`: Gestaltung
- `app.js`: Auswahl und Formularprüfung
- `manifest.json`: PWA-Metadaten
- `sw.js`: einfacher Offline-Shell-Cache

## Lokal ansehen
`index.html` im Browser öffnen. Für Service Worker/PWA-Funktionen ist eine Website über HTTPS (z. B. GitHub Pages) nötig.

## Wichtig
Dieser Stand berechnet **keine echten Routen** und enthält **keine Live-Fahrpläne oder verlässlichen Ticketpreise**. Das muss in einem nächsten Schritt mit geeigneten Routing- und Fahrplandiensten ergänzt und getestet werden. API-Schlüssel gehören nicht in öffentliches Frontend-JavaScript.

## Veröffentlichung mit GitHub Pages
1. Auf GitHub ein neues Repository namens `mova` erstellen.
2. Die sechs Dateien aus diesem Ordner hochladen (nicht den übergeordneten Ordner).
3. Änderungen mit `Commit changes` speichern.
4. Unter `Settings` → `Pages` bei `Build and deployment` die Quelle `Deploy from a branch` wählen.
5. Branch `main` und Ordner `/ (root)` auswählen und speichern.
6. Nach der Veröffentlichung zeigt GitHub die Website-Adresse im Pages-Bereich an.
