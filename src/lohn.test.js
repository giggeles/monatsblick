const { test } = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'), L = require('./lesen.js'), W = require('./lohn.js'); require('./steuer.js'); require('./sonder.js'); require('./vermoegen.js'); require('./einblick.js'); require('./lohn.js');
const page = s => s.replace(/^\n/, '').split('\n').flatMap((t, y) => [...t.matchAll(/\S+(?: \S+)*/g)].map(m => ({ s: m[0], x: m.index * 6, x2: (m.index + m[0].length) * 6, y: y * 11, h: 9 })));
const T = '2026-12-23', pick = (o, ...k) => k.map(x => o[x]);
/* Aufbau nach der Musterabrechnung von DATEV: Beschriftung oben, Wert darunter, Jahressummen unten links. */
const DATEV = `
Abrechnung der Brutto/Netto-Bezüge für November 2026                                      26.11.2026  Blatt: 1
Personal-Nr.  Geburtsdatum  StKl  Faktor  Ki.Frbtr.  Konfession  Freibetrag jährl.  Freibetrag mtl.  St-Tg.
00012         07.04.2000    1             0          ev                                              30
SV-Nummer     Krankenkasse             KK %   PGRS  BGRS   Eintritt     Austritt
11 070402 A   Muster Krankenkasse      17,05  101   1111   01.08.2023

Brutto-Bezüge
Lohnart  Bezeichnung                 Einheit  Menge   Faktor  Prozentzuschlag  St  SV  GB       Betrag
2000     Gehalt                                                                L   L   J      3.000,00
3000     Weihnachtsgeld                                                        S   E   J      1.500,00
4000     Jobticket steuerfrei                                                  F   F   J         49,00
                                                                              Gesamt-Brutto
                                                                                   4.549,00
Steuer/Sozialversicherung
     Steuer-Brutto    Lohnsteuer     Kirchensteuer  Solidaritätszuschlag                    Steuerrechtliche Abzüge
L         3.000,00        337,75             27,02                  0,00
S         1.500,00        361,00             28,88                  0,00                                     754,65
     KV-Brutto  RV-Brutto  AV-Brutto  PV-Brutto    KV-Beitrag   RV-Beitrag  AV-Beitrag  PV-Beitrag   SV-rechtliche Abzüge
      4.500,00   4.500,00   4.500,00   4.500,00        383,63       418,50       58,50      108,00                 968,63

Verdienstbescheinigung                                                Netto-Bezüge/Netto-Abzüge
Gesamt-Brutto             34.549,00   SV-Brutto     34.500,00         9840  VWL                               40,00-
Steuer-Brutto             34.500,00   KV-Beitrag     2.941,13         Netto-Verdienst                       2.825,72
Lohnsteuer                 3.738,50   RV-Beitrag     3.208,50
Kirchensteuer                299,08   AV-Beitrag       448,50         Auszahlungsbetrag                     2.785,72
Solidaritätszuschlag                  PV-Beitrag       828,00
`;
/* Listenaufbau mit Monats- und Jahresspalte, wie bei vielen großen Arbeitgebern. */
const SAP = `
Entgeltabrechnung                                    Abrechnungsmonat  10.2026
Muster AG                                            Personalnummer    12345678
Steuerklasse 1   Kinderfreibeträge 0,0   Konfession --   SV-Nr. 12070400A123
Bezeichnung                                           Tage/Std       Betrag EUR     Jahreswerte
Monatsentgelt                                                          2.500,00
Fahrtkostenzuschuss pauschal                                              60,00
Sachbezug Jobticket                                                       10,85
Gesamtbrutto                                                           2.560,00       25.600,00
Steuerbrutto                                                           2.500,00       25.000,00
Lohnsteuer                                                               211,33        2.113,30
Solidaritätszuschlag                                                       0,00            0,00
Krankenversicherung AN-Anteil                                            218,75        2.187,50
Rentenversicherung AN-Anteil                                             232,50        2.325,00
Arbeitslosenversicherung AN-Anteil                                        32,50          325,00
Pflegeversicherung AN-Anteil                                              60,00          600,00
Krankenversicherung AG-Anteil                                            218,75        2.187,50
Gesetzliches Netto                                                     1.804,92
Einbehalt Jobticket                                                       43,40-
Überweisung                                                            1.761,52
Konto DE12 6005 0101 0001 2345 67
`;
const EINFACH = `
Lohnabrechnung September 2026
Bruttogehalt                      3.200,00 €
Lohnsteuer                          384,58 €
Kirchensteuer                        30,77 €
Rentenversicherung                  297,60 €
Arbeitslosenversicherung             41,60 €
Krankenversicherung                 272,80 €
Pflegeversicherung                   76,80 €
Nettolohn                         2.095,85 €
Auszahlungsbetrag                 2.095,85 €
`;
test('Gehaltsabrechnung im Aufbau von DATEV', () => {
  const s = W.readSlip([page(DATEV)], T); a.ok(s);
  a.deepEqual(pick(s, 'ym', 'gross', 'net', 'out', 'rv', 'kv', 'av', 'pv'), ['2026-11', 454900, 282572, 278572, 41850, 38363, 5850, 10800]);
  a.deepEqual(pick(s, 'lst', 'kist', 'soli', 'tgross', 'diff'), [69875, 5590, 0, 450000, 0]);
  a.deepEqual(s.extra, [{ k: 'weihnacht', tax: 'lohn', v: 150000, name: 'Weihnachtsgeld' }, { k: 'ticket', tax: 'weg', v: 4900, name: 'Jobticket steuerfrei' }]);
  a.deepEqual(pick(s.year, 'gross', 'tgross', 'lst', 'kist', 'kv', 'rv', 'av', 'pv'), [3454900, 3450000, 373850, 29908, 294113, 320850, 44850, 82800]);
});
test('Gehaltsabrechnung als Liste mit Jahresspalte, Arbeitgeberanteil bleibt draußen', () => {
  const s = W.readSlip([page(SAP)], T);
  a.deepEqual(pick(s, 'ym', 'gross', 'tgross', 'lst', 'soli', 'kv', 'rv', 'av', 'pv', 'net', 'out', 'diff'), ['2026-10', 256000, 250000, 21133, 0, 21875, 23250, 3250, 6000, 180492, 176152, 0]);
  a.deepEqual(s.extra, [{ k: 'fahrt', tax: 'weg', v: 6000, name: 'Fahrtkostenzuschuss pauschal' }]);
  a.deepEqual(pick(s.year, 'gross', 'tgross', 'lst', 'rv'), [2560000, 2500000, 211330, 232500]);
});
test('Einfache Abrechnung und mehrere Monate in einer Datei', () => {
  const s = W.readSlip([page(EINFACH)], T); a.deepEqual(pick(s, 'ym', 'gross', 'lst', 'kist', 'soli', 'net', 'out', 'diff', 'year'), ['2026-09', 320000, 38458, 3077, null, 209585, 209585, 0, null]);
  const l = W.readPages([page(EINFACH), page(EINFACH.replace('September', 'August'))], T); a.deepEqual(l.map(x => [x.kind, x.ym]), [['lohn', '2026-09'], ['lohn', '2026-08']]);
  a.equal(W.readPages([page(DATEV)], T)[0].kind, 'lohn'); a.deepEqual(W.readPages([page('Rechnung\nSumme 12,00')], T), []);
});
test('Zweite Abrechnung für denselben Monat vermischt sich nicht mit der ersten', () => {
  const two = `Gehaltsabrechnung September 2026\nSonderzahlung            600,00\nGesamtbrutto             600,00\nLohnsteuer                90,00\nRentenversicherung        55,80\nNettoverdienst           454,20\nAuszahlung               454,20`;
  const alone = W.readPages([page(EINFACH)], T)[0], l = W.readPages([page(EINFACH), page(two)], T); a.equal(l.length, 1); a.deepEqual(l[0].extra, alone.extra); a.deepEqual([l[0].gross, l[0].out, l[0].second], [320000, 209585, { gross: 60000, out: 45420 }]); a.equal(alone.second, undefined);
  /* Eine andere Abrechnung für einen schon eingelesenen Monat ersetzt die Buchung, sie kommt nicht dazu. */
  const s = st({}), one = W.readSlip([page(EINFACH)], T), other = W.readSlip([page(two)], T); W.applySlip(s, one, { book: true }, T); W.applySlip(s, other, { book: true }, T);
  a.equal(s.tx.filter(t => t.slip === '2026-09').reduce((n, t) => n + t.amount, 0), 45420); a.equal(s.pays['2026-09'].out, 45420);
  /* Zweimal dieselbe Seite ist keine zweite Abrechnung. */
  a.equal(W.readPages([page(EINFACH), page(EINFACH)], T)[0].second, undefined);
});
test('Lohnsteuerbescheinigung', () => {
  const s = W.readCert([page(`
Ausdruck der elektronischen Lohnsteuerbescheinigung für 2025
Nachstehende Daten wurden maschinell an die Finanzverwaltung übertragen.
                                          1. Bescheinigungszeitraum                          01.01.-31.12.
                                                                                             EUR     Ct
Muster GmbH                               3. Bruttoarbeitslohn einschl. Sachbezüge
Personalnummer 12                         ohne 9. und 10.                                    36000   00
                                          4. Einbehaltene Lohnsteuer von 3.                   4053   00
                                          5. Einbehaltener Solidaritätszuschlag von 3.           0   00
                                          6. Einbehaltene Kirchensteuer des Arbeitnehmers von 3.  324   24
                                          17. Steuerfreie Arbeitgeberleistungen, die auf die Entfernungspauschale
                                          anzurechnen sind                                     588   00
                                          22. Arbeitgeberanteil/-zuschuss
                                          a) zur gesetzlichen Rentenversicherung              3348   00
                                          23. Arbeitnehmeranteil
                                          a) zur gesetzlichen Rentenversicherung              3348   00
                                          25. Arbeitnehmerbeiträge zur gesetzlichen Krankenversicherung  3069   00
                                          26. Arbeitnehmerbeiträge zur sozialen Pflegeversicherung        864   00
                                          27. Arbeitnehmerbeiträge zur Arbeitslosenversicherung           468   00
`)], T);
  a.deepEqual(s, { kind: 'bescheinigung', y: 2025, gross: 3600000, lst: 405300, soli: 0, kist: 32424, subst: null, way: 58800, rv: 334800, kv: 306900, pv: 86400, av: 46800 });
});

/* ---- Verbuchen ---- */
const st = x => Object.assign(C.freshState(), x), slip = (ym, x = {}) => ({ kind: 'lohn', ym, gross: 250000, tgross: 250000, lst: 21133, soli: 0, kist: 0, rv: 23250, kv: 21875, av: 3250, pv: 6000, net: 174492, out: 174492, diff: 0, year: null, extra: [], ...x });
const REC = { id: 'r1', name: 'Gehalt', amount: 175000, cat: 'gehalt', freq: 'm1', day: 28, next: '2026-12-28' };
test('Gehalt verbuchen: vorhandene Buchung bekommt den genauen Betrag, sonst entsteht eine neue', () => {
  const s = st({ rec: [{ ...REC }], tx: [{ id: 'a', date: '2026-11-28', amount: 175000, note: 'Gehalt', cat: 'gehalt', rid: 'r1', auto: true, c: 1 }] });
  W.applySlip(s, slip('2026-11'), { book: true, rec: true }, T); a.equal(s.tx.length, 1); a.deepEqual([s.tx[0].amount, s.rec[0].amount], [174492, 174492]);
  W.applySlip(s, slip('2026-11'), { book: true }, T); a.equal(s.tx.length, 1);
  const n = st({}); W.applySlip(n, slip('2026-10'), { book: true }, T); a.deepEqual(n.tx.map(t => [t.date, t.amount, t.cat]), [['2026-10-30', 174492, 'gehalt']]);
  W.applySlip(n, slip('2026-10'), { book: false }, T); a.equal(n.tx.length, 1); a.deepEqual(Object.keys(n.pays), ['2026-10']);
  /* Steht die Zahlung laut Vertrag kurz bevor, rückt der Vertrag weiter und trägt sie nicht noch einmal ein. */
  const v = st({ rec: [{ ...REC }] }); W.applySlip(v, slip('2026-12'), { book: true, date: '2026-12-23' }, T); C.postDue(v, '2026-12-31'); a.deepEqual([v.tx.length, v.rec[0].next], [1, '2027-01-28']);
});
test('Weihnachtsgeld und Ticket-Erstattung werden einzeln verbucht, das Ticket gleicht offene Zahlungen aus', () => {
  const tk = m => ({ id: 't' + m, date: `2026-${m}-02`, amount: -6300, note: 'Deutschlandticket', cat: 'mobil', c: 1 }), s = st({ rec: [{ ...REC }], tx: [tk('09'), tk('10'), tk('11')] });
  W.applySlip(s, slip('2026-11', { gross: 412600, net: 268000, out: 268000, extra: [{ k: 'weihnacht', tax: 'lohn', v: 150000, name: 'Weihnachtsgeld' }, { k: 'ticket', tax: 'weg', v: 12600, name: 'Jobticket' }] }), { book: true }, T);
  const l = s.tx.filter(t => t.amount > 0); a.deepEqual(l.map(t => [t.note, t.amount, t.bonus?.k, t.bonus?.gross]), [['Gehalt', 175000, undefined, undefined], ['Weihnachtsgeld', 80400, 'weihnacht', 150000], ['Jobticket', 12600, 'ticket', undefined]]);
  a.deepEqual(l[2].bonus.refs, ['t09', 't10']); a.deepEqual([s.pays['2026-11'].one, s.pays['2026-11'].way], [150000, 12600]);
  /* Der Kontoauszug zeigt eine Summe und erkennt sie wieder. */
  const r = L.matchRows(s, [{ date: '2026-11-27', amount: 268000, note: 'Gehalt', raw: '' }], T); a.equal(r[0].st, 'da');
  C.checkBackup(JSON.parse(JSON.stringify(s)));
});
test('Steuer: Jahreslohn aus Abrechnungen, Sonderzahlung nicht doppelt', () => {
  const s = st({}); for (const m of ['09', '10']) W.applySlip(s, slip('2026-' + m), { book: true }, T);
  a.equal(W.slipYear(s, 2026).gross, 250000 * 12); a.equal(globalThis.taxYear(s, 2026).pay.gross, 3000000);
  W.applySlip(s, slip('2026-11', { gross: 400000, tgross: 400000, lst: 60000, net: 270000, out: 270000, extra: [{ k: 'weihnacht', tax: 'lohn', v: 150000, name: 'Weihnachtsgeld' }], year: { gross: 2900000, lst: 270000 } }), { book: true }, T);
  const y = W.slipYear(s, 2026), t = globalThis.taxYear(s, 2026); a.deepEqual([y.gross, y.lst, y.open, y.all], [2900000 + 250000, 270000 + 21133, 1, true]); a.equal(t.pay.gross, 3150000); a.equal(t.pay.slips.months, 3);
  a.equal(W.slipYear(s, 2025), null); s.tax.years['2026'] = { pay: { month: false, gross: 3100000, lst: 1 } }; a.equal(globalThis.taxYear(s, 2026).pay.gross, 3100000);
});
/* ---- Aufbauten aus dem Testlabor (labor/), auf den Kern gekürzt ---- */
const slipOf = (s, o) => W.readPages([page(s)], '2026-12-28', o)[0];
/* Statt des Kommas läuft ein Strich durch die Spalte, Lohnart und Prozent stehen daneben. */
const STRICH = `
Bezeichnung          Lohnart  Prozent     Betrag  St. SV frei      ab Mon. 9
AUSBILDUNGSVERG.     135                 1.68400  LL
BRUTTO               699                 1.72610  *               6.90440
LOHNSTEUER           710                    4125-                    16500
 DAVON EB LS         711                     512- Lfd     36,13-
PFLEGEVERSICHERUNG   735      240           4143- Arbg.   31,07      12428
KRANKENVERSICHERUNG  740      875          15103- Arbg.  151,03      60412
RENTENVERSICHERUNG   750      930          16053- Arbg.  160,53      64212
ARBEITSLOSENVERSICH  770      130           2244- Arbg.   22,44       8976
NETTO                899                 1.30942  *
KANTINE/SHOP         881                    3815-
PARKPLATZ            950                     150-
SUMME BE-/ABZUEGE    955                    3965- *
UEBERTR.NACHBERECHG  966                    9640
UEBERWEISUNG         967                 1.36617  *
REST-BETRAG          355                                 1080,00
`;
test('Abrechnung ohne Kommas: der Strich in der Spalte trennt die Cent', () => {
  for (const opt of [undefined, { want: 'lohn' }]) { const o = slipOf(STRICH, opt); a.equal(o.kind, 'lohn'); a.deepEqual(pick(o, 'ym', 'gross', 'lst', 'kv', 'rv', 'av', 'pv', 'net', 'out', 'diff'), [null, 172610, 4125, 15103, 16053, 2244, 4143, 130942, 136617, 0]); a.deepEqual(o.after.map(x => x.v), [-3815, -150, 9640]); a.deepEqual(o.miss, []); }
  /* Der Strich wurde als Ziffer mitgelesen, das Ü als V, eine Ziffer ist verlesen und steht beim Arbeitgeber richtig. */
  const o = slipOf(STRICH.replace('1.36617', '1.366017').replace('UEBERWEISUNG', 'VEBERWEISUNG').replace('15103-', '15108-')); a.deepEqual(pick(o, 'kv', 'out', 'diff'), [15103, 136617, 0]);
  /* Zahlen mit Komma bleiben, wie sie sind. */
  a.deepEqual(W.commaless(L.toLines(page('Konto 12345\nBetrag  12,50\nPLZ 70173'))).map(l => l.t), ['Konto 12345', 'Betrag  12,50', 'PLZ 70173']);
});
test('Steht Gehalt auf dem Bild, wird es nie ein Kassenbon', () => {
  /* Fast alles unleserlich: Die App zeigt, was da ist, und fragt nach dem Rest. */
  const o = slipOf('Gehaltsabrechnung\nLohnsteuer\nKrankenversicherung\nRentenversicherung    120,00\nSumme  1080,00'); a.equal(o.kind, 'lohn'); a.deepEqual([o.gross, o.out, o.rv], [null, null, 12000]); a.ok(o.miss.includes('gross') && o.miss.includes('lst'));
  a.equal(slipOf('Bäckerei Muster\nHauptstraße 1, 70173 Stuttgart\nBrot  3,20 A\nBrezel  0,90 A\nSUMME EUR  4,10\nBar EUR  5,00\nRückgeld  0,90\n28.12.2026  09:14').kind, 'bon');
  a.deepEqual(W.readPages([page('Einkaufszettel\nMilch\nBrot')], T, { want: 'lohn' }), []);
});
test('Prozente, Rechengrundlagen und Euro vor dem Betrag stören nicht', () => {
  const o = slipOf(`
Entgeltabrechnung Oktober 2026
Gesamtbrutto                                       3.120,00 €
Lohnsteuer                                           349,75 €
Rentenversicherung (9,30 %)                          290,16 €
Arbeitslosenversicherung (1,30 %)                     40,56 €
Krankenversicherung (8,75 %)                         273,00 €
Pflegeversicherung (2,40 %)                           74,88 €
Nettoverdienst                                     2.091,65 €`); a.deepEqual(pick(o, 'ym', 'lst', 'rv', 'av', 'kv', 'pv', 'diff'), ['2026-10', 34975, 29016, 4056, 27300, 7488, 0]);
  const b = slipOf(`
Abrechnung November 2026       Basis      Satz      Betrag
Bruttolohn                                         2.530,00
Lohnsteuer                   2.530,00                214,33
Krankenversicherung          2.530,00     8,75       221,38
Rentenversicherung           2.530,00     9,30       235,29
Arbeitslosenversicherung     2.530,00     1,30        32,89
Pflegeversicherung           2.530,00     2,40        60,72
Nettolohn                                          1.765,39`); a.deepEqual(pick(b, 'gross', 'lst', 'kv', 'rv', 'av', 'pv', 'diff'), [253000, 21433, 22138, 23529, 3289, 6072, 0]);
  const e = slipOf('Lohnabrechnung 01.11.2026 - 30.11.2026\nGesamtbrutto     € 2700,00\n./. Lohnsteuer     € 274,08\n./. Rentenversicherung     € 251,10\n./. Arbeitslosenversicherung     € 35,10\n./. Krankenversicherung     € 236,25\n./. Pflegeversicherung     € 64,80\nNettolohn     € 1838,67'); a.deepEqual(pick(e, 'ym', 'gross', 'lst', 'net', 'diff'), ['2026-11', 270000, 27408, 183867, 0]);
});
test('Die Gegenprobe findet, was fehlt, und behauptet nichts auf Verdacht', () => {
  const s = 'Lohnabrechnung November 2026\nBruttolohn  2.850,00\nLohnsteuer  287,41\nKirchensteuer\nKrankenversicherung  249,38\nRentenversicherung  265,05\nArbeitslosenversicherung  37,05\nPflegeversicherung  68,40\nNettolohn  1.919,72';
  /* 22,99 sind 8 % der Lohnsteuer. */
  a.deepEqual(pick(slipOf(s), 'kist', 'diff'), [2299, 0]);
  /* Eine einzelne Lücke wird ausgerechnet und als berechnet gemeldet. */
  const k = slipOf(s.replace('Kirchensteuer\n', '').replace('  249,38', '').replace('1.919,72', '1.942,71')); a.deepEqual(pick(k, 'kv', 'calc', 'diff'), [24938, 'kv', 0]);
  /* Zwei Lücken bleiben Lücken. */
  const z = slipOf(s.replace('  249,38', '').replace('  287,41', '')); a.ok(z.diff > 0); a.deepEqual(z.miss.sort(), ['kist', 'kv', 'lst']);
  a.ok(W.slipScore(slipOf(s)) > W.slipScore(k) && W.slipScore(k) > W.slipScore(z));
});
test('Mehrere Lesedurchgänge desselben Blatts ergänzen sich', () => {
  const head = 'Lohnabrechnung November 2026\nBruttolohn  2.700,00\n', x = page(head + 'Lohnsteuer  274,08\nRentenversicherung\nKrankenversicherung  236,25\nNettolohn'), y = page(head + 'Lohnsteuer\nRentenversicherung  251,10\nArbeitslosenversicherung  35,10\nPflegeversicherung  64,80\nNettolohn  1.838,67');
  const o = W.readPages([x, y], '2026-12-28', { want: 'lohn', same: true }); a.equal(o.length, 1); a.deepEqual(pick(o[0], 'lst', 'rv', 'av', 'kv', 'pv', 'net', 'diff'), [27408, 25110, 3510, 23625, 6480, 183867, 0]);
});
test('Unglaubwürdige Auszahlung und verschriebener Monat', () => {
  const s = 'Lohnabrechnung Oktot,er 2026\nBruttolohn  2.700,00\nLohnsteuer  274,08\nRentenversicherung  251,10\nArbeitslosenversicherung  35,10\nKrankenversicherung  236,25\nPflegeversicherung  64,80\nNettolohn  1.838,67\nVWL  40,00-\nAuszahlungsbetrag  ';
  a.deepEqual(pick(slipOf(s + '1.798,67'), 'ym', 'out', 'open'), ['2026-10', 179867, undefined]);
  /* Verlesen: lieber nachfragen als 7.798,67 buchen. Ohne Punkt und Komma zählt, was zum Abzug passt. */
  a.deepEqual(pick(slipOf(s + '7.798,67'), 'out', 'open'), [183867, true]); a.equal(slipOf(s + '\n179867').out, 179867); a.deepEqual(pick(slipOf(s + '\n171867'), 'out', 'open'), [183867, true]);
  /* Eine Erstattung über dem Brutto ist möglich, wenn sie dasteht. */
  a.equal(slipOf(s.replace('VWL  40,00-', 'Erstattung Umzug  1.200,00') + '3.038,67').out, 303867);
});
