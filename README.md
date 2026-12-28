# Monatsblick
Finanz-App fürs Handy. Läuft ohne Server. Einträge liegen im localStorage, Belege und Zwischenstände in der IndexedDB des Geräts, mit eingeschalteter Sperre verschlüsselt. Die App baut keine Verbindung nach außen auf (CSP `connect-src 'none'`).

- `src/core.js` Rechenlogik, Tests: `cd src && node --test *.test.js`
- `src/steuer.js` erkennt Absetzbares, zählt Arbeitstage und schätzt die Erstattung, `src/vermoegen.js` rechnet Vermögen und Verlauf
- `src/depot.js` Käufe, Verkäufe, Rendite und Kapitalerträge, `src/rechner.js` die Rechner
- `src/sonder.js` Sonderzahlungen und offene Erstattungen, `src/app-sonder.js` die Oberfläche dazu und die verborgenen Beträge
- `src/belege.js` Fotos, PDFs und ZIP, `src/xlsx.js` die Excel-Datei
- `src/kauf.js` Tagesbetrag, Kauf durchrechnen, Gewohnheiten und Sätze mit mehreren Zahlungen, `src/app-tag.js` die Oberfläche dazu, `src/bewegung.js` alle Bewegungen und Gesten
- `src/schutz.js` Verschlüsselung, `src/app-schutz.js` Sperre, Face ID, Abdeckung und Zwischenstände
- `src/lesen.js` Kontoauszüge, `src/lohn.js` Gehaltsabrechnungen, `src/bon.js` Kassenbons und Wertpapierabrechnungen, `src/scan.js` öffnet PDF und Fotos, `src/app-lesen.js` die Oberfläche dazu
- `src/vertrag.js` Kündigungsschreiben und Kalenderdateien, `src/app-konten.js` die Oberfläche dazu, für weitere Konten und Umbuchungen
- Oberfläche: `app.js` Rahmen und Hinweise, `app-start.js` Rechnung, Monat und Jahr, `app-listen.js` Buchungen, Kalender, Fixkosten und Gehalt, `app-eintrag.js` das Eintragen, `app-vermoegen.js` und `app-depot.js` Vermögen, `app-steuer.js` Steuer, `app-einblick.js` Berichte und Kurven, `app-hilfe.js` Einstellungen, Anleitung, Testbereich und Monatsbericht, dazu `app.css` und `template.html`
- `cd src && node build.js` baut `docs/` (App zum Veröffentlichen über https) und `vorschau/` (Beispieldaten). Der Bau bricht ab, wenn der Code nicht lesbar ist oder eine Funktion zweimal vorkommt, denn alle Dateien landen in einem gemeinsamen Skript
- Schrift: Public Sans, Lizenz in `src/font-LICENSE.txt`. App-Symbol: `src/icon.svg`, daraus sind die PNG in `docs/` gerechnet

## Gestaltung
Leitgedanke: Der Monat ist eine Rechnung. Untereinander stehen Posten mit Vorzeichen, unten steht das Ergebnis mit doppeltem Strich. Was oben steht, ergibt unten genau die Zahl, auf jeder Seite.

- Bausteine in `app-start.js`: `bill` (Posten, aufklappbar), `kid` (Zeile in einem Posten), `hero` (Ergebnis mit Doppelstrich). Die Zeilen in einem Posten müssen den Posten ergeben. Ein Browsertest prüft das auf allen zehn Seiten mit einer Rechnung.
- Drei Bereiche oben (Monat, Vermögen, Steuer), unten nur der Knopf „Eintragen“. Alles Weitere steht als Zeile unter der Rechnung.
- Zahlen in Listen ohne €-Zeichen (`zahl`, `zahl0`), in Sätzen mit.
- Vier Farben zur Wahl (`settings.ton`): Oliv (Standard), Tinte, Graphit, Kiefer. Jede hell und dunkel, nach der Einstellung des Geräts. Diagramme leiten ihre Farben daraus ab. Der ältere Wert `settings.farbe` wird nicht mehr gelesen.
- Unter der Rechnung lassen sich Blöcke ein- und ausblenden (`settings.cards`).

## Jeden Tag
Ziel: Eintragen dauert höchstens ein paar Sekunden, und die App sagt vor dem Kauf etwas, nicht erst danach. Rechenteil `src/kauf.js` (Tests: `kauf.test.js`), nichts davon speichert zusätzliche Daten.

- Schnell eintragen (`habits`): Ausgaben, die in 90 Tagen mindestens zweimal vorkamen, gewichtet nach Wochentag und Alter. Bei festem Preis bucht ein Tipp, schwankt der Preis, fragt die App nur nach dem Betrag.
- Wirkung beim Tippen (`effect` in `app-tag.js`): was nach der Buchung frei bleibt, der Tagesbetrag ab morgen und der Rest im Budget.
- Kauf durchrechnen (`buyCheck`): jetzt, nächster Monat oder ansparen. „Knapp“ heißt, dass weniger als die Hälfte des Tagesbetrags bleibt. Es ist eine Rechnung, keine Empfehlung.
- Heute (`dayLeft`): der Tagesbetrag vom Morgen minus das, was heute schon weg ist.
- Ein Satz, mehrere Buchungen (`parseSaid`): „12,50 Rewe und 4,20 Bäcker“ oder ausgeschriebene Zahlen. Diktieren übernimmt die Tastatur des Geräts, die App selbst hört nie zu.
- Eigenes Zahlenfeld: Das Blatt zeigt die neue Zeile und darunter sofort das neue Ergebnis. Kategorien und weitere Angaben erscheinen an derselben Stelle wie das Zahlenfeld (`dock`). Nach dem Speichern steht „Rückgängig“ neben dem Knopf „Eintragen“.
- Strichliste (`tally`): Tage in Folge, an denen höchstens der Tagesbetrag ausgegeben wurde. Es zählen nur Tage mit Eintrag oder bestätigtem Kurz-Check. `settings.serie` merkt sich die zuletzt gezeigte Zahl.
- Ist die Tastatur offen, bleibt Speichern darüber sichtbar (`keys` in `bewegung.js`). Ein versehentlich geschlossenes Blatt lässt sich zurückholen.

## Bewegung
`src/bewegung.js` vergleicht die Seite vor und nach jedem Zeichnen und bewegt nur, was sich geändert hat. Die Seite ist immer schon fertig gezeichnet, kein Tipp wartet auf eine Animation.

- Eintragen: Der Betrag fliegt in seinen Posten, die Ziffern dort und im Ergebnis rollen weiter, der Doppelstrich zieht sich neu.
- Beim Öffnen rechnet sich die Rechnung einmal von oben nach unten vor (`auftakt`).
- Gefeiert wird nur, was geschafft ist: ein erreichtes Sparziel (`cheer`), ein Monat mit Rest (`abrechnen`), ein neuer Strich in der Strichliste (`tallyDraw`).
- Gesten: auf der Rechnung wischen wechselt Monat oder Jahr, das Blatt am Kopf nach unten ziehen schließt es.
- Mit „Bewegung reduzieren“ in den Geräteeinstellungen entfällt alles.

## Einblicke
Rechenteil `src/einblick.js` (Tests: `einblick.test.js`), Oberfläche `src/app-einblick.js`. Ausgangspunkt waren die Bezahlfunktionen anderer Apps, die ohne Bank und Server gehen:

| Funktion | Vorbild |
|---|---|
| Tempo: Plan und Ist als Kurve unter der Rechnung, Verlauf gegen den Schnitt der Monate davor | [Copilot](https://help.copilot.money/en/articles/6045480-dashboard-tab-overview) |
| Budgets mit Übertrag (`settings.roll` = Startmonat) und Umschichten (`state.shift`) | [Finanzguru Plus](https://reisetopia.de/guides/finanzen/finanzguru/), [Copilot](https://help.copilot.money/en/articles/3790828-budget-rollovers) |
| Projekte (`state.sets`, `tx.set`), zum Beispiel für Reisen | [Finanzguru Plus](https://www.diefinanzarena.de/blog/finanzguru-anleitung) |
| Geldfluss, Zahlungskalender, Berichte zum Wischen, Zukunftsrechner | [Monarch](https://www.monarch.com/features/tracking) |
| Abo-Check mit Preisänderungen, Notgroschen in Monaten | Finanzguru |

- Kurz-Check: geht Tage ohne Eintrag durch und fragt einmal in der Woche nach dem Kontostand. `state.check.done` ist der letzte geklärte Tag. Ein Unterschied wird als „Nicht zugeordnet“ gebucht.
- Monatsabschluss: endet mit der Entscheidung, was mit dem Rest passiert. `state.closed` merkt sich angesehene Berichte. Wochenweise Entscheidungen halten länger als Mitteilungen ([Übersicht](https://www.financialaha.com/articles/why-budgeting-apps-fail-after-3-months/)).
- Zukunft: feste Rendite auf Depot, Krypto und Altersvorsorge, Rest nur Einzahlungen. Keine Prognose, keine Empfehlung.
- Mehrere eintragen: eine Buchung je Zeile. Passt zu einer Kurzbefehle-Automation, die Zahlungen mit Apple Pay in eine Notiz schreibt ([Auslöser](https://walletpalapp.github.io/apple-pay-expense-tracker-shortcuts.html), [bekannte Aussetzer](https://developer.apple.com/forums/thread/765516)). Nicht auf einem echten iPhone getestet.
- Mitteilungen und Widgets gehen ohne Server nicht.

## Einlesen
Kontoauszug als CSV oder PDF, Gehaltsabrechnung, Lohnsteuerbescheinigung und Wertpapierabrechnung als PDF, alles auch als Foto, dazu Kassenbons. Die App erkennt selbst, was es ist. Keine Datei verlässt das Gerät, Kontoauszüge werden nicht aufgehoben, Lohnunterlagen auf Wunsch bei den Steuerunterlagen.

- PDF-Text liest [PDF.js](https://mozilla.github.io/pdf.js/), Fotos und Scans [Tesseract.js](https://github.com/naptha/tesseract.js). Beide liegen in `src/lib/` (7,4 MB, Lizenzen in `src/lib/LIZENZEN.txt`), laden erst beim ersten Einlesen und bleiben danach im Cache `monatsblick-lib`. In `ocr-worker-7.0.0.js` ist eine Stelle geändert, sie steht oben in der Datei. Neue Fassungen brauchen neue Dateinamen, weil der Cache Updates übersteht.
- Die CSP erlaubt dafür `'self'`, `'wasm-unsafe-eval'` und Worker aus `blob:`. `connect-src 'none'` gilt weiter, auch für die Bibliotheken.
- Zeilen entstehen aus den Positionen der Textstücke (`toLines`), nicht aus festen Vorlagen je Bank. Schiefe Fotos werden vorher gerade gerechnet (`tiltOf`, `straighten`).
- Gegenprobe Kontoauszug: Anfangsstand plus Buchungen gleich Endstand. Nur wenn sie aufgeht oder keine Kontostände dabei sind, übernimmt die App den Kontostand. Gegenprobe Lohn: Brutto minus Abzüge gleich Netto.
- Gehaltsabrechnung: Zuerst zählt die Beschriftung (`SLIP`), dann die Rechnung. Geht Brutto minus Abzüge nicht im Netto auf, sucht `balance` unter allen Beträgen auf dem Blatt die Zuordnung, die aufgeht, gestützt auf die festen Sätze von Rente, Arbeitslosigkeit, Pflege und Kirchensteuer. Druckt der Betrieb statt des Kommas einen Strich durch die Spalte, setzt `commaless` die Kommas wieder ein. Bleibt etwas offen, fragt das Blatt danach (`miss`, `calc`, `open`). Ab drei typischen Wörtern (`paywords`) wird ein Bild nie als Kassenbon gelesen.
- Fotos bereitet `scan.js` vor: helle Schrift auf dunklen Balken umkehren (`lighten`), Schatten ausgleichen (`flatten`), Tabellenlinien entfernen (`unline`). Geht die Gegenprobe beim Lohn nicht auf, folgen bis zu vier weitere Lesedurchgänge mit anderer Einstellung, notfalls zusammen ausgewertet.
- Rückgaben: Eine Gutschrift eines bekannten Ladens zeigt mit `tx.of` auf den Kauf. Gesucht wird derselbe Laden (`sameShop`, `buyOf`), höchstens 130 Tage zurück und nicht mehr, als der Kauf noch wert ist. Von Hand geht es über „Geld zurückbekommen“ am Kauf oder über „Rückzahlung“ beim Eintragen, dort bis zu einem Jahr zurück. Die Rückzahlung steht in der Kategorie des Kaufs und zieht mit um (`alignBacks`), `taxNet` rechnet sie aus den absetzbaren Beträgen heraus.
- Prüfen des Auszugs: Oben stehen nur Namen ohne Kategorie, der Rest ist ab sieben Buchungen nach Kategorien gebündelt (`kats` in `app-lesen.js`).
- Zweite Gehaltsabrechnung für denselben Monat in einer Datei: Es gilt die erste, die zweite nennt das Blatt mit ihrer Auszahlung (`second`). Kommt später eine andere Abrechnung für einen schon gespeicherten Monat, warnt das Blatt, dass sie die alte samt Buchung ersetzt.
- Abgleich (`matchRows`): schon da, anderer Betrag, geplanter Vertrag, neu. Zweimal einlesen bucht nichts doppelt. Selbst gewählte Kategorien merkt sich `state.rules`.
- Gehaltsabrechnungen stehen je Monat in `state.pays`. Daraus rechnet `slipYear` das Steuerjahr hoch, bis die Lohnsteuerbescheinigung da ist. Weihnachtsgeld, Fahrtkosten und Ticket werden als Sonderzahlung mit Art getrennt gebucht. Das Netto einer Sonderzahlung ist geschätzt, die Summe stimmt mit der Auszahlung überein.
- Getestet mit nachgebauten Dateien, nicht mit echten Auszügen und nicht auf einem iPhone. Nach veröffentlichten Mustern: [Volksbank](https://www.vr-memmingen.de/content/dam/f0203-0/cloud-transfer/banking/anleitungen/eka/Muster_eka.pdf), [Sparkasse](https://international.uni-koeln.de/sites/international/aaa/92/92pdf/REFUGEES_pdf/92pdf_ARS_Kontoauszug_Beispiel_2021_07.pdf), [ING](https://www.ing.de/binaries/content/assets/pdf/sparen-anlegen/extra-konto/kontoauszug_tagesgeld.pdf), [DKB-CSV](https://gist.github.com/pr130/5165ca90088ea1c7b873edf7ddb951e3), [DATEV](https://www.datev.de/dnlexom/v2/content/documents/1021475/pdf). Aus dem Gedächtnis: Commerzbank, comdirect, N26, Deutsche Bank, Trade Republic, Revolut.

### Testlabor für Gehaltsabrechnungen
`labor/` zeichnet 15 erfundene Abrechnungen in verschiedenen Aufmachungen und macht aus jeder sechs Bilder: sauber, klein, Foto, schlechtes Foto, Bildschirmfoto, quer. Dann liest die gebaute App jedes Bild und das Labor vergleicht Monat, Brutto, jede Abgabe, Netto, Auszahlung und Zulagen mit den richtigen Werten. Braucht Playwright und Pillow.

```
node labor/labor.js bilder              Bilder zeichnen (Ordner LABOR, Standard /tmp/labor)
node labor/labor.js lesen               alle einlesen und vergleichen
node labor/labor.js lesen strich 1/3    nur ein Muster, nur ein Drittel
node labor/labor.js pruefen             nur die Auswertung wiederholen, ohne Texterkennung
```

Eigene Bilder kommen mit ihren richtigen Werten nach `LABOR/eigene/` (`name.jpg`, `name.json`) und bleiben außerhalb des Repos. Eine neue Aufmachung ist ein Eintrag in `labor/vorlagen.js`. Handyfotos sind nachgerechnet, nicht mit einem iPhone aufgenommen.

## Depot und Kapitalerträge
Käufe, Verkäufe, Dividenden, Zinsen und Vorabpauschalen stehen in `state.trades`, Freistellungsaufträge in `state.fsa`. Kurse trägt man selbst ein, abgerufen wird nichts.

- Verkauft wird rechnerisch immer zuerst, was zuerst gekauft wurde. Fehlt ein Kauf, sagt die App, dass der Gewinn unbekannt ist, statt ihn zu raten.
- Die Rendite im Jahr ist der Zinssatz, zu dem Ein- und Auszahlungen genau den heutigen Wert ergeben.
- Teilfreistellung: Aktienfonds 30 %, Mischfonds 15 %, Immobilienfonds 60 %, mit Schwerpunkt im Ausland 80 % (§ 20 InvStG). Basiszins für die Vorabpauschale: 2023 2,55 %, 2024 2,29 %, 2025 2,53 %, 2026 3,20 % (BMF, zuletzt 13.1.2026, nachgelesen bei haufe.de und finanz.de).
- Verluste mit Aktien zählen nur gegen Gewinne mit Aktien. Das Bundesverfassungsgericht hat das am 17.11.2026 beanstandet (2 BvL 3/21), es gilt bis zu einer neuen Regel weiter, längstens bis 31.12.2027 (nachgelesen bei beck-aktuell.de und steuertipps.de).
- Krypto: Verkäufe innerhalb eines Jahres mit Freigrenze, 1.000 € ab 2024, davor 600 €.

## Rechner
Zwölf Rechner in `src/rechner.js`, vorbelegt mit den eigenen Zahlen. Sie speichern nichts und empfehlen nichts.

- Altersvorsorgedepot ab 2027 (BGBl. 2026 I Nr. 156, nachgelesen bei finanz.de und portora.de): 50 % Zulage auf die ersten 360 €, 25 % bis 1.800 €, zusammen höchstens 540 € im Jahr, je Kind bis 300 €, einmalig 200 € unter 25.
- Vermögenswirksame Leistungen: Arbeitnehmersparzulage bis 40.000 € zu versteuerndem Einkommen, Fonds 20 % auf 400 €, Bausparen 9 % auf 470 € (steuerschroeder.de).

## Export, Testbereich und Kalender
- Excel-Datei mit Buchungen, Monaten, Fixkosten und Depot (`src/xlsx.js`, ohne fremde Bibliothek), Monatsbericht zum Drucken, Tabelle als CSV.
- Testbereich: Der echte Stand bleibt im Arbeitsspeicher (`TEST`), `save()` schreibt solange nichts. Schließen oder Neuladen beendet ihn.
- Kalenderdateien für Kündigungsfristen, Steuerfristen und eine monatliche Erinnerung an den Kontoauszug. Beträge stehen nicht darin.

## Bewusst nicht dabei
Bankabruf, Mitteilungen und Widgets brauchen eine Bank oder einen Server. Familienmodus, Vorführung, eine Startseite nur mit großen Knöpfen und die Zusammenveranlagung fehlen, weil die App für eine Person gedacht ist.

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
Gelten für Arbeitnehmer in Einzelveranlagung ohne Kinder. Das Ergebnis ist eine Schätzung, keine Steuerberatung. Jedes Jahr ist eine Zeile in `TAXYEARS` in `src/steuer.js`. Fehlt ein Jahr, rechnet die App mit dem letzten bekannten und sagt das. Stand 24.12.2026, die Einkommensteuerreform 2027 ist noch nicht beschlossen.

Die Seite führt in drei Schritten durch: Lohn, vierzehn kurze Fragen (`FRAGEN`), Unterlagen und ELSTER-Werte. Ab 2022 lassen sich frühere Jahre nachholen. Arbeitsweg und Arbeitszeitraum gelten je Jahr, wenn man sie nur dort ändert (`tax.years[y].way`, `from`, `until`).

- Freiwillige Abgabe: 2022 bis 31.12.2026, 2023 bis 31.12.2027, 2024 bis 31.12.2028. In den letzten 60 Tagen steht das ganz oben auf der Startseite (`taxEnding`), außer das Jahr ist erledigt oder die geschätzte Erstattung liegt unter 20 €.
- Tarife 2022 bis 2024: lohn-info.de und bmf-steuerrechner.de, Freigrenzen beim Soli: finanzverwaltung.nrw.de, Altersvorsorge 2022 und 2023: steuertipps.de.
- Höchstbetrag der Altersvorsorge 2024: [lohnsteuer-kompakt.de](https://www.lohnsteuer-kompakt.de/fag/2024/384/bis_zu_welcher_hoehe_kann_ich_vorsorgeaufwendungen_absetzen), Homeoffice und Arbeitnehmer-Pauschbetrag 2022 und 2023: [vlh.de](https://www.vlh.de/presse/pressemitteilungen/2023-die-neue-deutlich-hoehere-homeoffice-pauschale.html), Pflichtfristen: [haufe.de](https://www.haufe.de/steuern/steuerwissen-tipps/abgabefristen-fuer-die-steuererklaerungen-2019-bis-2025_170_572872.html)
- Sozialversicherung 2022: [lohn-info.de](https://lohn-info.de/sozialversicherungsbeitraege2022.html), 2023: [LfF Bayern](https://www.lff.bayern.de/media/r2an32ci/sozialversicherungsw_2023.pdf), 2024: [GKV-Spitzenverband](https://gkv-spitzenverband.de/media/dokumente/presse/zahlen_und_grafiken/20240101_Faktenblatt_Rechengroessen_Beitragsrecht.pdf). Die Pflege 2023 ist ein Mittelwert, weil sich der Satz zum 1. Juli geändert hat.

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
- Unter 740 px eine Spalte. Ab 740 px und beim quer gehaltenen Handy steht die Rechnung links fest und rechts läuft der Rest. Beim quer gehaltenen Handy liegt das Zahlenfeld neben der Zeile. Ab 1180 px teilen sich lange Übersichten in zwei Spalten.
- Jedes Gerät hat seine eigenen Daten. Von einem zum anderen kommen sie nur über eine Sicherung.
