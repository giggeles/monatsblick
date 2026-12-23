# Monatsblick
Finanz-App fürs Handy. Läuft ohne Server, Daten nur in localStorage des Geräts.

- `src/core.js` Rechenlogik, Tests: `cd src && node --test core.test.js`
- `src/app.js`, `app.css`, `template.html` Oberfläche
- `cd src && node build.js` baut `docs/` (App zum Veröffentlichen über https) und `vorschau/` (Beispieldaten)
- Schrift: Hanken Grotesk, Lizenz in `src/font-LICENSE.txt`

## Gestaltung: „Der rote Faden“
Die App ist eine olivgrüne Segeltuchtasche (#364328). Jeder Bereich hat einen Gegenstand: Geldbeutel (Monat), Kassenbon (Buchungen), Umschlag mit Fadenverschluss (Verträge), Maßband (Auswertung), Garnrollen (Budgets), Einmachglas (Sparziele) und ein angenähter Knopf zum Eintragen.

- Der rote Faden läuft durch die Ösen aller Etiketten, `sew()` in `src/app.js` zeichnet ihn. Ist mehr verplant als eingenommen, reißt er.
- Rot ist nur für den Faden und für Stellen da, die Aufmerksamkeit brauchen. Messing steht für Geld, das da ist.
- Gegenstände: `src/objects.js`. Münzen im Geldbeutel, Garn auf den Rollen und Füllhöhe im Glas zeigen echte Werte.
- Schrift für Zahlen und Überschriften: Barlow Semi Condensed, Lizenz in `src/font-barlow-LICENSE.txt`
