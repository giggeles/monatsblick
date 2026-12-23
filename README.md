# Monatsblick
Finanz-App fürs Handy. Läuft ohne Server. Einträge liegen im localStorage, Belege und Zwischenstände in der IndexedDB des Geräts, mit eingeschalteter Sperre verschlüsselt. Die App baut keine Verbindung nach außen auf (CSP `connect-src 'none'`).

- `src/core.js` Rechenlogik, Tests: `cd src && node --test core.test.js steuer.test.js sonder.test.js schutz.test.js`
- `src/steuer.js` erkennt Absetzbares, zählt Arbeitstage und schätzt die Erstattung, `src/vermoegen.js` rechnet Vermögen und Verlauf
- `src/sonder.js` Sonderzahlungen und offene Erstattungen, `src/app-sonder.js` die Oberfläche dazu und die verborgenen Beträge
- `src/belege.js` Fotos, PDFs und ZIP, `src/app-steuer.js` und `src/app-vermoegen.js` die Oberfläche dazu
- `src/schutz.js` Verschlüsselung, `src/app-schutz.js` Sperre, Face ID, Abdeckung und Zwischenstände
- `src/app.js`, `app.css`, `template.html` Oberfläche
- `cd src && node build.js` baut `docs/` (App zum Veröffentlichen über https) und `vorschau/` (Beispieldaten)
- Schrift: Hanken Grotesk, Lizenz in `src/font-LICENSE.txt`

## Gestaltung: „Der rote Faden“
Die App ist eine olivgrüne Segeltuchtasche (#364328). Jeder Bereich hat einen Gegenstand: Geldbeutel (Monat), Kassenbon (Buchungen), Umschlag mit Fadenverschluss (Verträge), Akte mit Fadenheftung (Steuer), Nähkästchen (Vermögen), Maßband (Auswertung), Garnrollen (Budgets), Einmachglas (Sparziele) und ein angenähter Knopf zum Eintragen.

- Der rote Faden läuft durch die Ösen aller Etiketten, `sew()` in `src/app.js` zeichnet ihn. Ist mehr verplant als eingenommen, reißt er.
- Rot ist nur für den Faden und für Stellen da, die Aufmerksamkeit brauchen. Messing steht für Geld, das da ist.
- Gegenstände: `src/objects.js`. Münzen im Geldbeutel, Garn auf den Rollen und Füllhöhe im Glas zeigen echte Werte.
- Schrift für Zahlen und Überschriften: Barlow Semi Condensed, Lizenz in `src/font-barlow-LICENSE.txt`

## Schutz
- Ein zufälliger Schlüssel (AES-GCM, 256 Bit) verschlüsselt Einträge, Belege und Zwischenstände. Der Code gibt ihn über PBKDF2-SHA-256 mit 600.000 Runden frei ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)), Face ID über einen Passkey mit PRF ([ab iOS 18](https://www.corbado.com/blog/passkeys-prf-webauthn)). Code und Passwörter werden nie gespeichert.
- Ohne Code, Face ID oder Sicherung sind die Daten nicht wiederherstellbar.
- Sicherungen haben ein eigenes Passwort. Den daraus berechneten Schlüssel merkt sich die App in den Einstellungen (`settings.bk`), er steht nicht in der Datei. Ältere unverschlüsselte Sicherungen lassen sich weiter laden.
- Tabelle (CSV) und Steuermappe sind absichtlich unverschlüsselt.
- Nicht abgedeckt: ein manipuliertes iPhone, jemand, der den Code kennt, und ein fremder Zugriff auf das GitHub-Konto, aus dem die App geladen wird.

## Sonderzahlungen und Erstattungen
Eine Sonderzahlung ist eine normale Einnahme mit dem Zusatz `bonus` (Art, Versteuerung, Zeitraum, Notiz, Brutto, erstattete Buchungen). Arten und Erkennungswörter stehen in `BONUS` in `src/sonder.js`.

- Weihnachtsgeld, Urlaubsgeld, Bonus und Nachzahlungen zählen in dem Jahr, in dem sie ankommen, voll zum Brutto. Die Steuer darauf ist die Differenz zweier Jahresrechnungen, einmal mit und einmal ohne Zahlung ([steuertipps.de](https://www.steuertipps.de/steuern-finanzen-news/beruf-ausbildung/weihnachtsgeld-wie-viel-bleibt-nach-steuern-uebrig)). Fehlt das Brutto, schätzt die App es aus dem Betrag auf dem Konto. Ist die Lohnsteuerbescheinigung eingetragen, gilt nur sie.
- Zuschüsse zum Deutschlandticket ([steuertipps.de](https://www.steuertipps.de/beruf-job/werbungskosten/deutschlandticket-und-steuern-was-gilt-fuer-den-arbeitgeber-zuschuss)) und pauschal versteuerte Fahrtkosten ([lohnsteuer-kompakt.de](https://www.lohnsteuer-kompakt.de/fag/2025/453/was_kann_ich_absetzen_bei_leistungen_meines_arbeitgebers_fuer_fahrten_zur_arbeit)) sind kein zusätzliches Einkommen, kürzen aber die Entfernungspauschale. Bei 25 Prozent Pauschalsteuer entfällt die Kürzung.
- Offene Erstattungen: `state.backs` merkt sich je Name, ob der Arbeitgeber zahlt, `tx.back` die Ausnahme für eine Buchung. Offen ist, was in keiner Erstattung (`bonus.refs`) steht. „Noch frei“ enthält das Geld erst, wenn es da ist.

## Verborgene Beträge
`HIDE` lässt `eur()` und `eur0()` überall dieselbe Maske liefern. Dateien entstehen über `real()` und enthalten echte Werte. Es ist ein Sichtschutz, keine Sperre: Balken und Verläufe bleiben ohne Zahlen sichtbar.

## Steuerwerte
Gelten für Arbeitnehmer in Einzelveranlagung ohne Kinder. Das Ergebnis ist eine Schätzung, keine Steuerberatung. Jedes Jahr ist eine Zeile in `TAXYEARS` in `src/steuer.js`. Fehlt ein Jahr, rechnet die App mit dem letzten bekannten und sagt das. Stand 23.12.2026, die Einkommensteuerreform 2027 ist noch nicht beschlossen.

- Tarif 2026: [§ 32a EStG](https://www.gesetze-im-internet.de/estg/__32a.html), 2025: [finanz-tools.de](https://www.finanz-tools.de/einkommensteuer/berechnung-formeln/2025)
- Pauschalen und Höchstbeträge 2025 und 2026: [steuertipps.de](https://www.steuertipps.de/downloads/article/aav_11899642847/1/aav_cs_pauschbetraege-2025-2026.pdf)
- Soli: [TK](https://www.tk.de/firmenkunden/service/fachthemen/fachthema-beitraege/solidaritaetszuschlag-bundesfinanzhof-2075802), Gewerkschaft ab 2026: [lohnsteuer-kompakt.de](https://www.lohnsteuer-kompakt.de/steuerwissen/gewerkschaftsbeitraege-absetzen-ab-2026-zusaetzlich-zum-arbeitnehmer-pauschbetrag/)
- Haushalt und Handwerker: [lohnsteuer-kompakt.de](https://www.lohnsteuer-kompakt.de/texte/2026/84/haushaltsnahe_aufwendungen), Belastungsgrenze: [steuertipps.de](https://www.steuertipps.de/lexikon/z/zumutbare-belastung)
- Fristen: [finanz.de](https://www.finanz.de/news/termine-steuererklaerung-fristen-2027-11001/), Zeilen 2025: [Anlage N](https://www.buhl.de/steuer/wp-content/uploads/sites/31/2026/02/Anlage_N_2025.pdf)
