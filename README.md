# Monatsblick
Finanz-App fürs Handy. Läuft ohne Server, Daten nur in localStorage des Geräts.

- `src/core.js` Rechenlogik, Tests: `cd src && node --test core.test.js`
- `src/app.js`, `app.css`, `template.html` Oberfläche
- `cd src && node build.js` baut `docs/` (App zum Veröffentlichen über https) und `vorschau/` (Beispieldaten)
- Schrift: Hanken Grotesk, Lizenz in `src/font-LICENSE.txt`
