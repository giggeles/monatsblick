# Monatsblick
Finanz-App fürs Handy. Läuft ohne Server. Einträge liegen im localStorage, Belege und Zwischenstände in der IndexedDB des Geräts, mit eingeschalteter Sperre verschlüsselt. Die App baut keine Verbindung nach außen auf (CSP `connect-src 'none'`).

- `src/core.js` Rechenlogik, Tests: `cd src && node --test core.test.js steuer.test.js sonder.test.js schutz.test.js einblick.test.js lesen.test.js lohn.test.js konten.test.js`
- `src/steuer.js` erkennt Absetzbares, zählt Arbeitstage und schätzt die Erstattung, `src/vermoegen.js` rechnet Vermögen und Verlauf
- `src/sonder.js` Sonderzahlungen und offene Erstattungen, `src/app-sonder.js` die Oberfläche dazu und die verborgenen Beträge
- `src/belege.js` Fotos, PDFs und ZIP, `src/app-steuer.js` und `src/app-vermoegen.js` die Oberfläche dazu
- `src/schutz.js` Verschlüsselung, `src/app-schutz.js` Sperre, Face ID, Abdeckung und Zwischenstände
- `src/lesen.js` Kontoauszüge, `src/lohn.js` Gehaltsabrechnungen, `src/scan.js` öffnet PDF und Fotos, `src/app-lesen.js` die Oberfläche dazu
- `src/vertrag.js` Kündigungsschreiben und Fristen als Kalenderdatei, `src/app-konten.js` die Oberfläche dazu, für weitere Konten und Umbuchungen
- `src/app.js`, `app.css`, `template.html` Oberfläche
- `cd src && node build.js` baut `docs/` (App zum Veröffentlichen über https) und `vorschau/` (Beispieldaten)
- Schrift: Hanken Grotesk, Lizenz in `src/font-LICENSE.txt`

## Gestaltung: „Das Zifferblatt“
Der Monat läuft wie auf einer Uhr, von Gehalt zu Gehalt. Das Blatt auf der Startseite ist das einzige gezeichnete Stück, alles andere besteht aus Linien, Skalen und Weißraum.

- Je Strich ein Tag, der Zeiger steht auf heute, vergangene Tage sind blasser. Der Messingbogen ist das freie Geld, das noch da ist. Liegt der Zeiger auf Messing, gibt man langsamer aus, als der Monat vergeht. Die Lücke dazwischen wird sonst rot.
- Punkte am Rand sind Fixkosten, die noch kommen, Dreiecke Einnahmen. Ein Tipp auf das Blatt öffnet den Kalender.
- Oliv (#364328) für Blatt und Knöpfe, Messing für Geld, das da ist, gebläuter Stahl für Sparen und Vergleiche, Rot nur für Warnungen. Die Diagrammfarben Oliv, Kupfer, Stahl und Messing sind auf Farbenblindheit geprüft und immer beschriftet.
- Zeichnungen: `src/zifferblatt.js`. Schrift für Zahlen und Überschriften: Jost, Lizenz in `src/font-jost-LICENSE.txt`

## Einblicke
Rechenteil `src/einblick.js` (Tests: `einblick.test.js`), Oberfläche `src/app-einblick.js`. Ausgangspunkt waren die Bezahlfunktionen anderer Apps, die ohne Bank und Server gehen:

| Funktion | Vorbild |
|---|---|
| Tempo: Plan und Ist am Blatt, Verlauf gegen den Schnitt der Monate davor | [Copilot](https://help.copilot.money/en/articles/6045480-dashboard-tab-overview) |
| Budgets mit Übertrag (`settings.roll` = Startmonat) und Umschichten (`state.shift`) | [Finanzguru Plus](https://reisetopia.de/guides/finanzen/finanzguru/), [Copilot](https://help.copilot.money/en/articles/3790828-budget-rollovers) |
| Sammlungen (`state.sets`, `tx.set`) für Reisen und Projekte | [Finanzguru Plus](https://www.diefinanzarena.de/blog/finanzguru-anleitung) |
| Geldfluss, Zahlungskalender, Berichte zum Wischen, Zukunftsrechner | [Monarch](https://www.monarch.com/features/tracking) |
| Abo-Check mit Preisänderungen, Notgroschen in Monaten | Finanzguru |

- Kurz-Check: geht Tage ohne Eintrag durch und fragt einmal in der Woche nach dem Kontostand. `state.check.done` ist der letzte geklärte Tag. Ein Unterschied wird als „Nicht zugeordnet“ gebucht.
- Monatsabschluss: endet mit der Entscheidung, was mit dem Rest passiert. `state.closed` merkt sich angesehene Berichte. Wochenweise Entscheidungen halten länger als Mitteilungen ([Übersicht](https://www.financialaha.com/articles/why-budgeting-apps-fail-after-3-months/)).
- Zukunft: feste Rendite auf Depot, Krypto und Altersvorsorge, Rest nur Einzahlungen. Keine Prognose, keine Empfehlung.
- Mehrere eintragen: eine Buchung je Zeile. Passt zu einer Kurzbefehle-Automation, die Zahlungen mit Apple Pay in eine Notiz schreibt ([Auslöser](https://walletpalapp.github.io/apple-pay-expense-tracker-shortcuts.html), [bekannte Aussetzer](https://developer.apple.com/forums/thread/765516)). Nicht auf einem echten iPhone getestet.
- Mitteilungen und Widgets gehen ohne Server nicht.

## Einlesen
Kontoauszug als CSV oder PDF, Gehaltsabrechnung und Lohnsteuerbescheinigung als PDF, alles auch als Foto. Die App erkennt selbst, was es ist. Keine Datei verlässt das Gerät, Kontoauszüge werden nicht aufgehoben, Lohnunterlagen auf Wunsch bei den Steuerunterlagen.

- PDF-Text liest [PDF.js](https://mozilla.github.io/pdf.js/), Fotos und Scans [Tesseract.js](https://github.com/naptha/tesseract.js). Beide liegen in `src/lib/` (7,4 MB, Lizenzen in `src/lib/LIZENZEN.txt`), laden erst beim ersten Einlesen und bleiben danach im Cache `monatsblick-lib`. In `ocr-worker-7.0.0.js` ist eine Stelle geändert, sie steht oben in der Datei. Neue Fassungen brauchen neue Dateinamen, weil der Cache Updates übersteht.
- Die CSP erlaubt dafür `'self'`, `'wasm-unsafe-eval'` und Worker aus `blob:`. `connect-src 'none'` gilt weiter, auch für die Bibliotheken.
- Zeilen entstehen aus den Positionen der Textstücke (`toLines`), nicht aus festen Vorlagen je Bank. Schiefe Fotos werden vorher gerade gerechnet (`tiltOf`, `straighten`).
- Gegenprobe Kontoauszug: Anfangsstand plus Buchungen gleich Endstand. Nur wenn sie aufgeht oder keine Kontostände dabei sind, übernimmt die App den Kontostand. Gegenprobe Lohn: Brutto minus Abzüge gleich Netto.
- Abgleich (`matchRows`): schon da, anderer Betrag, geplanter Vertrag, neu. Zweimal einlesen bucht nichts doppelt. Selbst gewählte Kategorien merkt sich `state.rules`.
- Gehaltsabrechnungen stehen je Monat in `state.pays`. Daraus rechnet `slipYear` das Steuerjahr hoch, bis die Lohnsteuerbescheinigung da ist. Weihnachtsgeld, Fahrtkosten und Ticket werden als Sonderzahlung mit Art getrennt gebucht. Das Netto einer Sonderzahlung ist geschätzt, die Summe stimmt mit der Auszahlung überein.
- Getestet mit nachgebauten Dateien, nicht mit echten Auszügen und nicht auf einem iPhone. Nach veröffentlichten Mustern: [Volksbank](https://www.vr-memmingen.de/content/dam/f0203-0/cloud-transfer/banking/anleitungen/eka/Muster_eka.pdf), [Sparkasse](https://international.uni-koeln.de/sites/international/aaa/92/92pdf/REFUGEES_pdf/92pdf_ARS_Kontoauszug_Beispiel_2021_07.pdf), [ING](https://www.ing.de/binaries/content/assets/pdf/sparen-anlegen/extra-konto/kontoauszug_tagesgeld.pdf), [DKB-CSV](https://gist.github.com/pr130/5165ca90088ea1c7b873edf7ddb951e3), [DATEV](https://www.datev.de/dnlexom/v2/content/documents/1021475/pdf). Aus dem Gedächtnis: Commerzbank, comdirect, N26, Deutsche Bank, Trade Republic, Revolut.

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

## Konten, Bargeld und Umbuchungen
- Das Girokonto ist der Kontostand in den Einstellungen. Weitere Konten und Bargeld sind Posten im Vermögen (`giro`, `tag`, `bar`). Eine Buchung mit `acc` läuft über dieses Konto, ohne `acc` über das Girokonto.
- Umbuchungen liegen in `moves`, nicht bei den Buchungen. Deshalb zählen sie nirgends als Einnahme oder Ausgabe.
- „8 Bäcker bar“ bucht vom Bargeld. Bei bekannten Empfängern schlägt die App das zuletzt benutzte Konto vor.
- Beim Einlesen eines Auszugs wählt man das Konto, verglichen wird nur mit diesem. Abhebungen werden zur Umbuchung, sobald es Bargeld gibt.

## Gehaltsmonat
- Der Monat beginnt mit dem Tag, an dem das Gehalt gebucht ist (`startOf` in `core.js`). Das gilt von selbst, wenn der feste Tag schon der Gehaltstag war, sonst über die Einstellungen. Fehlt eine Zahlung, zählt der vereinbarte Tag.
- Am Gehalt lässt sich wählen, ob es vor oder nach einem Wochenende oder Bankfeiertag kommt. Ein eingelesener Auszug rückt das automatisch gebuchte Gehalt auf den echten Tag.
- „Noch frei“ nennt dazu, wie viel davon noch für Budgets gedacht ist.

## Kündigen
- Zu jedem Vertrag gibt es ein Schreiben zum Teilen oder Kopieren. Name, Adresse und Kundennummer bleiben auf dem Gerät.
- Kündigungsfristen lassen sich als Kalenderdatei mit Erinnerung speichern, ohne Beträge.

## Bildschirmgrößen
- Unter 740 px eine Spalte mit Leiste unten. Ab 740 px und beim quer gehaltenen Handy steht die Leiste links, der dunkle Teil fest daneben und rechts läuft der Inhalt. Ab 1180 px teilt er sich in zwei Spalten.
- Jedes Gerät hat seine eigenen Daten. Von einem zum anderen kommen sie nur über eine Sicherung.
