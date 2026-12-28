/* Einstellungen als Menü, Anleitung, „Was ist neu?“, Testbereich, Excel, Druck und Termine für den Kalender. */
const NEWSID = 'neu:2026-12-28c';
const SETT = {
  monat: ['Mein Monat beginnt', () => `<label><span>Beginn</span><select id="startDay">${payRec(S) ? `<option value="pay" ${typeof startOf(S) === 'number' ? '' : 'selected'}>mit dem Gehalt, etwa am ${payRec(S).day}.</option>` : ''}${Array.from({ length: 28 }, (_, i) => `<option value="${i + 1}" ${startOf(S) === i + 1 ? 'selected' : ''}>immer am ${i + 1}.</option>`).join('')}</select></label><p class="sub gap">${payRec(S) ? 'Kommt das Gehalt früher oder später, richtet sich der Monat nach dem Datum der Buchung. „Noch frei“ reicht so genau bis zum nächsten Gehalt.' : 'Trag dein Gehalt unter Fixkosten ein, dann kann der Monat mit dem Gehalt beginnen.'}</p>`],
  cats: ['Eigene Kategorien', () => catSettings()],
  einlesen: ['Einlesen', () => scanSettings()],
  sicherung: ['Sicherung', () => { const st = S.settings; return `<p class="sub">Deine Daten und Belege liegen nur auf diesem Gerät. Geht es verloren, hilft nur eine Sicherung. ${st.lastBackup ? `Letzte Sicherung: ${dLong(st.lastBackup)}.` : 'Bisher gibt es keine.'} Die Datei ist mit deinem Passwort verschlüsselt.</p>${PREVIEW ? '<p class="sub">In dieser Vorschau lassen sich keine Dateien speichern.</p>' : '<button class="btn" data-a="export">Sicherung speichern</button>'}<button class="btn sec" data-a="import">Sicherung laden</button>${st.bk ? '<button class="btn sec" data-a="pass-change">Passwort ändern</button>' : ''}
  ${PREVIEW ? '' : '<section><h2>Frühere Stände</h2><p class="sub">Etwas Falsches gelöscht? Die App hebt die letzten 14 Tage auf, an denen du sie benutzt hast.</p><button class="btn sec" data-a="snaps">Früheren Stand zurückholen</button></section>'}`; }],
  export: ['Excel und Drucken', () => PREVIEW ? '<p class="sub">In dieser Vorschau lassen sich keine Dateien speichern.</p>' : `<p class="sub">Diese Dateien sind nicht verschlüsselt. Jeder, der sie bekommt, kann sie lesen.</p><section><h2>Excel</h2><p class="sub">Alles in einer Datei: Buchungen, Monate, Fixkosten, Gehalt, Vermögen, Depot und Sparziele.</p><button class="btn sec" data-a="xlsx">Excel-Datei speichern</button><button class="btn sec" data-a="csv">Nur Buchungen als CSV</button></section><section><h2>Drucken</h2><p class="sub">Eine Seite mit Einnahmen, Ausgaben und Fixkosten. Öffne sie und wähle dort Drucken.</p><label><span>Monat</span><select id="druckM">${Array.from({ length: 24 }, (_, i) => shiftMonth(cur(), -i)).filter((m, i) => !i || S.tx.some(t => periodOf(t.date, startOf(S)) === m)).map(m => `<option value="${m}">${mName(m)}</option>`).join('')}</select></label><button class="btn sec" data-a="druck">Monatsbericht speichern</button></section>`],
  farben: ['Farben', () => lookSettings()],
  verbergen: ['Beträge verbergen', () => hideSettings()],
  sperre: ['Sperre', () => lockSettings()],
  erinnern: ['Erinnern lassen', () => remindSettings()],
  test: ['Testbereich', () => '<p>Hier probierst du alles aus, ohne dass sich an deinen Einträgen etwas ändert.</p><p class="sub">Nichts davon wird gespeichert. Beendest du den Testbereich oder schließt die App, ist alles wieder wie vorher.</p><button class="btn" data-a="test-start" data-v="">Mit einer Kopie meiner Daten</button><button class="btn sec" data-a="test-start" data-v="1">Mit erfundenen Beispieldaten</button>'],
  weg: ['Alles löschen', () => '<p>Entfernt alle Einträge, Belege und früheren Stände von diesem Gerät. Das lässt sich nicht rückgängig machen.</p><p class="sub">Speichere vorher eine Sicherung, wenn du die Daten noch einmal brauchst.</p><button class="btn del" data-a="wipe">Alle Daten löschen</button>']
};
/* Was im Testbereich nicht geht, weil es die echten Daten berührt. */
const NOTEST = new Set(['export', 'import', 'wipe', 'snaps', 'snap-load', 'lock-set', 'lock-change', 'lock-off', 'face-set', 'face-off', 'pass-change']);
function settingsSheet(k) {
  if (SETT[k]) return sheet(SETT[k][0], `<button class="link back" data-a="settings">${ic('l')}<span>Alle Einstellungen</span></button><div class="sett">${SETT[k][1]()}</div>`);
  const st = S.settings, b = balanceNow(S, today()), go = (i, t, s, k, v = '') => infoRow(i, '', t, s, v, 'settings', k), grp = (t, l) => `<section><h3>${t}</h3><ul class="list">${l.join('')}</ul></section>`;
  sheet('Einstellungen', `${grp('Dein Geld', [
    infoRow('gehalt', '', 'Kontostand', b === null ? 'noch nicht eingetragen' : 'abgleichen, wenn er nicht mehr stimmt', b === null ? '' : eur(b), 'balance'),
    go('home', 'Mein Monat beginnt', typeof startOf(S) === 'number' ? `immer am ${startOf(S)}.` : 'mit dem Gehalt', 'monat'),
    infoRow('sparen', '', 'Reserve', 'bleibt immer auf dem Konto', st.reserve ? eur0(st.reserve) : 'keine', 'reserve'),
    infoRow('stat', '', 'Budgets', 'Grenzen je Kategorie', String(Object.keys(S.budgets).length || 'keine'), 'budgets'),
    go('shopping', 'Eigene Kategorien', 'mit eigenem Namen und Symbol', 'cats', String(S.cats.length || 'keine'))])}
  ${grp('Daten', [
    go('up', 'Einlesen', 'Kontoauszug, Gehalt, Depot, Kassenbon', 'einlesen'),
    TEST ? '' : go('down', 'Sicherung', st.lastBackup ? `zuletzt am ${dShort(st.lastBackup)}` : 'noch keine gespeichert', 'sicherung'),
    go('list', 'Excel und Drucken', 'Tabelle oder Monatsbericht', 'export')])}
  ${grp('App', [
    go('sun', 'Farben', TONE.find(t => t[0] === st.ton)[1], 'farben'),
    infoRow('stat', '', 'Seite anpassen', 'Blöcke unter der Rechnung wählen und sortieren', '', 'cards'),
    go('eye', 'Beträge verbergen', st.stillStart ? 'bei jedem Öffnen' : 'nur mit dem Auge oben', 'verbergen'),
    PREVIEW || TEST ? '' : go('lock', 'Sperre', DEK ? `an${lockMeta()?.face ? `, mit ${bio()}` : ''}` : 'aus', 'sperre'),
    go('bell', 'Erinnern lassen', 'Kalender und Kurzbefehle', 'erinnern')])}
  ${grp('Hilfe', [infoRow('help', '', 'Anleitung', 'Kurz erklärt, was wo geht', '', 'help'), infoRow('gift', '', 'Was ist neu?', NEWS[0][0], '', 'news'), PREVIEW || TEST ? '' : go('cube', 'Testbereich', 'Alles ausprobieren, nichts wird gespeichert', 'test')])}
  ${TEST ? '' : `<section><ul class="list">${infoRow('x', 'rot', 'Alles löschen', 'Entfernt alle Einträge von diesem Gerät', '', 'settings', 'weg')}</ul></section>`}<p class="sub gap">Monatsblick, Stand ${NEWS[0][0]}. Kein Konto, kein Server, keine Werbung.</p>`);
}

/* ---- Anleitung ---- */
const HELP = [
  ['Die ersten fünf Minuten', '<p>Lies zuerst einen Kontoauszug ein oder tipp Gehalt, Miete und Verträge selbst ein. Dann noch den Kontostand von heute. Ab da rechnet die App von selbst weiter.</p>'],
  ['So liest du die Rechnung', '<p>Oben steht, was in diesem Monat reinkommt. Darunter geht ab, was fest ist, was du ausgegeben und was du gespart hast. Über dem doppelten Strich steht, was noch frei ist. Auch Zahlungen, die erst noch abgehen, sind schon abgezogen.</p><p>Tipp auf eine Zeile, dann klappt sie auf und zeigt, woraus sie besteht. Vermögen und Steuer sind genauso aufgebaut.</p>'],
  ['Was bedeutet die Strichliste?', '<p>Sie zählt die Tage in Folge, an denen du nicht mehr ausgegeben hast, als für den Tag frei war. Ein Tag zählt, wenn du etwas eingetragen oder ihn im Kurz-Check bestätigt hast. Jeder fünfte Strich geht quer. Ein teurer Tag beendet die Reihe, danach fängt sie von vorn an. Fixkosten zählen nicht mit.</p>'],
  ['Ausgaben schnell eintragen', '<p>Beim Monat steht unter <b>Schnell eintragen</b>, was du oft kaufst. Kostet es immer gleich viel, genügt ein Tipp. Sonst fragt die App nur nach dem Betrag. Vertippt? Unten steht <b>Rückgängig</b>.</p><p>Der Knopf <b>Eintragen</b> öffnet eine neue Zeile in deiner Rechnung: Betrag tippen, fertig. In das Feld <b>Wofür?</b> passen auch mehrere Zahlungen auf einmal: <b>12,50 Rewe und 4,20 Bäcker</b>. Mit dem Mikrofon auf der iPhone-Tastatur kannst du den Satz sprechen.</p><p>Eine Zahlung auf mehrere Kategorien aufteilen oder für andere auslegen geht unter <b>Mehr</b>.</p>'],
  ['Kann ich mir das leisten?', '<p>Die Rechnung rechnet beim Tippen mit und zeigt, was danach noch frei ist und was das pro Tag heißt. Bei größeren Beträgen führt <b>Kauf durchrechnen</b> weiter: jetzt kaufen, nächsten Monat oder ansparen. Du findest es auch beim Monat unter <b>Weitere Seiten</b> und bei den Rechnern.</p>'],
  ['Wischen und Ziehen', '<p>Wisch auf der Rechnung nach links oder rechts, um den Monat zu wechseln. Ein Fenster schließt sich, wenn du es oben nach unten ziehst. Hattest du schon etwas getippt, holt <b>Weiter eintragen</b> es zurück.</p>'],
  ['Fixkosten und Verträge', '<p>Die App trägt sie am Fälligkeitstag selbst ein. Mit Laufzeit und Kündigungsfrist erinnert sie dich rechtzeitig und schreibt dir auf Wunsch die Kündigung.</p><p>Ist eine Rate nur einmal anders, nimm <b>Nur beim nächsten Mal anders</b>.</p>'],
  ['Dateien einlesen', '<p>Die Gehaltsabrechnung liest du unter <b>Eintragen</b>, <b>Einnahme</b> ein, einen Kontoauszug unter Buchungen.</p><p>Es gehen Kontoauszug, Gehaltsabrechnung, Lohnsteuerbescheinigung, Wertpapierabrechnung und Kassenbon. Die App erkennt selbst, was es ist, und zeigt dir alles, bevor sie etwas einträgt. Was schon drinsteht, kommt nicht doppelt.</p><p>Beim Kontoauszug stehen oben die Namen, die sie noch nicht kennt. Alles andere ist nach Kategorien gebündelt. Tipp auf eine Zeile, um die Buchungen darin zu sehen oder zu ändern.</p><p>PDF und CSV sind genauer als ein Foto.</p>'],
  ['Etwas zurückgeschickt?', '<p>Öffne den Kauf unter Buchungen und tipp auf <b>Geld zurückbekommen</b>. Der Betrag zählt dann nicht als Einnahme, sondern senkt die Ausgabe in derselben Kategorie. Was du zurückbekommen hast, setzt die App auch nicht mehr von der Steuer ab.</p><p>Beim Einlesen eines Kontoauszugs sucht sie den passenden Kauf selbst.</p>'],
  ['Mehrere Buchungen auf einmal ändern', '<p>Tippe unter Buchungen auf <b>Mehrere ändern</b>. Dann bekommen alle dieselbe Kategorie, dasselbe Projekt oder werden gelöscht.</p>'],
  ['Depot, Käufe und Verkäufe', '<p>Leg den Posten unter Vermögen an. Mit eingetragenen Käufen, Verkäufen und Dividenden kennt die App deine Stückzahl, deinen Gewinn und die Rendite im Jahr. Den Kurs trägst du selbst ein, weil die App keine Verbindung ins Netz aufbaut.</p>'],
  ['Kapitalerträge und Pauschbetrag', '<p>Unter Steuer, Kapitalerträge steht, wie viel von deinem Pauschbetrag noch frei ist und wie du ihn auf deine Banken verteilt hast. Gewinne aus Verkäufen rechnet die App nach dem Prinzip „zuerst gekauft, zuerst verkauft“.</p>'],
  ['Steuererklärung', '<p>Drei Schritte: Lohn eintragen, Fragen mit Ja oder Nein beantworten, Werte bei Mein ELSTER abtippen. Alles Absetzbare aus deinen Buchungen sammelt die App im Lauf des Jahres. Freiwillig geht das vier Jahre rückwirkend.</p>'],
  ['Sind meine Daten sicher?', '<p>Alles liegt nur auf diesem Gerät. Die App baut keine Verbindung nach außen auf, das verbietet ihr sogar der Browser. Mit einem Code sind die Daten zusätzlich verschlüsselt.</p><p>Speichere ab und zu eine Sicherung. Lösche die App nicht vom Home-Bildschirm, sonst sind die Einträge weg.</p>'],
  ['Die Zahl stimmt nicht mit der Bank überein', '<p>Öffne Einstellungen, Kontostand, und trag den Stand aus deiner Banking-App ein. Den Unterschied bucht die App als „Nicht zugeordnet“, ab da stimmt es wieder.</p>'],
  ['iPhone und Mac', '<p>Beide haben einen eigenen Speicher und gleichen sich nicht ab. Mit einer Sicherung bringst du die Daten vom einen aufs andere Gerät. Dabei ersetzt sie dort alles.</p>']
];
const helpSheet = () => sheet('Anleitung', `<p class="sub">Tippe auf ein Thema.</p>${HELP.map(([t, h]) => `<details><summary>${t}</summary>${h}</details>`).join('')}${PREVIEW || TEST ? '' : '<button class="btn sec" data-a="settings" data-v="test">Im Testbereich ausprobieren</button>'}`);
const NEWS = [
  ['28. Dezember 2026, Abend', ['Geld zurück: Eine Rücksendung hängt jetzt am Kauf. Sie zählt nicht als Einnahme, sondern senkt die Ausgabe, auch bei der Steuer.', 'Beim Kontoauszug findet die App den passenden Kauf zur Gutschrift selbst', 'Kontoauszug schneller prüfen: Zugeordnetes ist nach Kategorien gebündelt, offen bleibt nur, was du entscheiden musst', 'Steckt in der Datei eine zweite Gehaltsabrechnung für denselben Monat, vermischt die App sie nicht mehr mit der ersten', 'Läuft die Frist für eine alte Steuererklärung ab, steht das ganz oben']],
  ['28. Dezember 2026, Nachmittag', ['Neuer Aufbau: Monat, Jahr, Vermögen und Steuer stehen da wie eine Rechnung. Jede Zeile klappt auf.', 'Eintragen mit eigenem Zahlenfeld. Die Rechnung rechnet beim Tippen mit.', 'Gespeicherte Beträge fliegen in ihre Zeile, das Ergebnis rollt weiter', 'Strichliste für Tage, an denen du im Rahmen bleibst, und eine kleine Feier, wenn ein Sparziel voll ist', 'Vier Farben zur Wahl, neu ist Oliv', 'Deine Einträge sind alle noch da']],
  ['28. Dezember 2026, Vormittag', ['Gehaltsabrechnung einlesen direkt beim Eintragen: Plus, Einnahme, dann PDF oder Foto wählen', 'Fotos von Abrechnungen liest die App viel sicherer, auch ohne Kommas in den Beträgen, und fragt nach, wenn etwas fehlt']],
  ['24. Dezember 2026, Nachmittag', ['Schnell eintragen: Was du oft kaufst, ist mit einem Tipp gebucht', 'Beim Tippen steht sofort da, was danach noch frei ist', 'Kauf durchrechnen: jetzt, nächsten Monat oder ansparen', 'Der Betrag für heute auf der Übersicht', 'Mehrere Zahlungen in einem Satz, getippt oder diktiert', 'Speichern liegt jetzt über der Tastatur', 'Monat wechseln durch Wischen, Fenster schließen durch Ziehen']],
  ['24. Dezember 2026, Vormittag', ['Neues Aussehen: eine Zahl, ein Satz, darunter die Details. Drei Farben zur Wahl.', 'Jahresansicht, Gehaltsübersicht und eigene Kategorien', 'Buchungen aufteilen, mehrere auf einmal ändern, Geld für andere auslegen', 'Käufe, Verkäufe und Dividenden mit Rendite, Verteilung und 13 Rechnern', 'Kapitalerträge mit Pauschbetrag, Vorabpauschale und Verlusttöpfen', 'Steuer in drei Schritten, auch für die Jahre ab 2022', 'Wertpapierabrechnung und Kassenbon einlesen', 'Excel-Datei, Monatsbericht, Termine für den Kalender, Testbereich']],
  ['23. Dezember 2026', ['Kontoauszug und Gehaltsabrechnung einlesen', 'Mehrere Konten, Bargeld und Umbuchungen', 'Kündigungsschreiben und Fristen', 'Sperre mit Code und Face ID']]
];
const newsSheet = () => { if (!S.dismissed[NEWSID]) { S.dismissed[NEWSID] = 1; save(); render(); } sheet('Was ist neu?', NEWS.map(([d, l]) => `<section><h2>${d}</h2><ul class="news">${l.map(t => `<li>${t}</li>`).join('')}</ul></section>`).join('')); };

/* ---- Testbereich: TEST hält den echten Stand fest, solange er läuft. save() schreibt dann nichts (siehe app.js). ---- */
function testStart(demo) {
  save(); TEST = JSON.stringify(S); undo = null; close();
  if (demo) { adopt(demoState(today())); S.settings.demo = false; S.settings.ton = JSON.parse(TEST).settings.ton; }
  UI = freshUI(); render(); scrollTo(0, 0); toast('Der Testbereich läuft');
}
function testEnd() { if (!TEST) return; const s = TEST; TEST = null; undo = null; if (D().open) close(); adopt(checkBackup(JSON.parse(s))); UI = freshUI(); render(); wake(); scrollTo(0, 0); toast('Testbereich beendet, alles ist wie vorher'); }

/* ---- Bericht zum Drucken ---- */
function monthDoc(ym) {
  const T = today(), s = summary(S, ym, T), row = (a, b, c = '') => `<tr class="${c}"><td>${a}</td><td>${b}</td></tr>`, cats = Object.entries(s.cats).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), tx = [...s.tx].sort((a, b) => a.date < b.date ? -1 : 1), inc = s.income + s.incomeOpen, sv = s.saved + s.savedOpen;
  return real(() => `<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Monatsbericht ${mName(ym)}</title><style>body{font:15px/1.45 system-ui,sans-serif;color:#1a1f16;max-width:760px;margin:32px auto;padding:0 18px}h1{margin:0}h2{font-size:17px;margin:28px 0 6px}p{color:#5b6153;margin:4px 0}table{width:100%;border-collapse:collapse}td{padding:5px 0;border-bottom:1px solid #dcdfd4;vertical-align:top}td:last-child{text-align:right;white-space:nowrap}.s td{font-weight:650;font-size:21px;border-top:1.5px solid;border-bottom:4px double}@media print{body{margin:0;max-width:none}h2{break-after:avoid}tr{break-inside:avoid}}</style><h1>${mName(ym)}</h1><p>${dLong(s.from)} bis ${dLong(s.to)}</p>
<h2>Rechnung</h2><table>${row('Eingenommen', eur(inc))}${row('− Fixkosten', eur(s.fix + s.fixOpen))}${row('− Ausgegeben', eur(s.spent))}${sv ? row('− Gespart', eur(sv)) : ''}${s.reserve ? row('− Reserve', eur(s.reserve)) : ''}${row(s.free < 0 ? 'Es fehlen' : 'Frei', eur(Math.abs(s.free)), 's')}</table>
${cats.length ? `<h2>Ausgaben nach Kategorie</h2><table>${cats.map(([k, v]) => row(esc(CATS[k] || k), eur(v))).join('')}</table>` : ''}
${tx.length ? `<h2>Buchungen</h2><table>${tx.map(t => row(`${dShort(t.date)} ${esc(t.note || CATS[t.cat])}`, eur(t.amount))).join('')}</table>` : ''}</html>`);
}

/* ---- Termine für den Kalender ---- */
function taxDates() {
  const T = today(), now = +T.slice(0, 4), l = [];
  for (let y = firstTaxYear; y <= now; y++) { const o = S.tax.years[y], p = taxParams(y), must = p.pflicht && T <= p.pflicht; if (o?.done || T > p.frei || (y < now - 1 && !o?.pay && !S.tx.some(t => t.date.slice(0, 4) === String(y)))) continue; l.push({ id: 'steuer' + y, d: must ? p.pflicht : p.frei, s: `Steuererklärung ${y} abgeben`, t: must ? `Letzter Tag, wenn du abgeben musst. Freiwillig geht es bis ${deDate(p.frei)}.` : 'Letzter Tag für die freiwillige Steuererklärung.', alarm: ['-P27DT15H', '-P6DT15H'] }); }
  return l;
}
const remindDates = day => [{ id: 'auszug', d: nextDay(day), s: 'Kontoauszug in Monatsblick einlesen', t: 'Dazu Gehaltsabrechnung und Depotabrechnungen vom letzten Monat.', every: 'FREQ=MONTHLY', alarm: ['PT18H'] }];

const A_HILFE = {
  settings: v => settingsSheet(v), help: helpSheet, news: newsSheet,
  'test-start': v => testStart(!!v), 'test-end': testEnd,
  xlsx: async () => { await give(`finanzen-${today()}.xlsx`, zip(xlsxFiles(bookOf(S, today()))), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); },
  druck: () => { const m = $('#druckM')?.value || ymNow(); give(`monatsbericht-${m}.html`, monthDoc(m), 'text/html'); },
  'ics-tax': () => give('steuerfristen.ics', icsOf(taxDates()), 'text/calendar'),
  'ics-month': () => give('kontoauszug.ics', icsOf(remindDates(+$('#icsDay').value)), 'text/calendar')
};
