const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'), X = require('./steuer.js'), V = require('./vermoegen.js'); require('./einblick.js'); require('./sonder.js'); require('./lohn.js');
const tx = (date, amount, note, x) => ({ id: 'a' + Math.random().toString(36).slice(2), date, amount, note, cat: 'sonst', c: 5, ...x });
const st = (o, t) => { const s = Object.assign(C.freshState(), o); Object.assign(s.tax, t); return s; };
const P = X.taxParams(2026), P5 = X.taxParams(2025);

test('Tarif: Grenzen schließen nahtlos an, Beispielwerte stimmen', () => {
  a.equal(X.incomeTax(12348, P), 0); a.equal(X.incomeTax(12096, P5), 0);
  for (const p of [P, P5]) for (const z of [p.gf, p.z2, p.z3, p.z4]) { const d = X.incomeTax(z + 1, p) - X.incomeTax(z, p); a.ok(d >= 0 && d <= 1, `${p.y} ${z}: ${d}`); }
  a.equal(X.incomeTax(40000, P), 7209); a.equal(X.incomeTax(80000, P), 22464); a.equal(X.incomeTax(300000, P), 115529);
});
test('Soli: Freigrenze und Milderungszone', () => {
  a.equal(X.soliOf(2035000, P), 0); a.equal(X.soliOf(2135000, P), 11900); a.equal(X.soliOf(5000000, P), 275000);
});
test('Feiertage und Arbeitstage', () => {
  a.equal(X.easter(2026), '2026-04-05'); a.equal(X.easter(2025), '2025-04-20'); a.equal(X.easter(2027), '2027-03-28');
  a.ok(X.holidays(2026, 'SN').has('2026-11-18')); a.ok(X.holidays(2026, 'BW').has('2026-06-04')); a.ok(!X.holidays(2026, 'BE').has('2026-06-04'));
  const w = { km: 24, car: true, days: [1, 2, 3, 4, 5], ho: 0, off: 0, land: 'BW', from: '', until: '' };
  a.equal(X.workDays(st({}, { way: w }), 2026).office, 252);
  const d = X.workDays(st({}, { way: { ...w, ho: 1, off: 30 }, trips: [{ id: 'x', name: '', date: '2026-02-02', n: 22, km: 10 }] }), 2026);
  a.deepEqual([d.ho, d.office], [40, 160]);
  a.equal(X.workDays(st({}, { way: { ...w, from: '2026-10-01' } }), 2026).all, 65);
});
test('Entfernungspauschale 2025 gestaffelt, 2026 einheitlich, Tickets wenn höher', () => {
  a.equal(X.wayCost(30, 100, P5), 100 * (20 * 30 + 10 * 38)); a.equal(X.wayCost(30, 100, P), 114000); a.equal(X.wayCost(10.9, 1, P), 380);
  const s = st({ tx: Array.from({ length: 12 }, (_, i) => tx(`2026-${String(i + 1).padStart(2, '0')}-01`, -6300, 'Deutschlandticket')) }, { way: { km: 3, car: false, days: [1, 2, 3, 4, 5], ho: 0, off: 30, land: 'BW', from: '', until: '' } });
  const r = X.taxYear(s, 2026); a.equal(r.way.flat, 222 * 3 * 38); a.equal(r.way.val, 75600); a.ok(r.way.useTick);
});
test('Auswärts: Tagesfahrten und mehrtägige Reise', () => {
  a.equal(X.tripCost({ n: 10, km: 35, long: true }).sum, 10 * 70 * 30 + 14000);
  a.equal(X.tripCost({ n: 4, km: 200, multi: true, other: 20000, back: 10000 }).sum, 400 * 30 + 2800 + 5600 + 10000);
});
test('Erkennen: eindeutig, fragen, gelernt, abgelehnt', () => {
  a.deepEqual(X.guessTax('Haftpflicht', -5490), { k: 'vorsorge', sure: true }); a.deepEqual(X.guessTax('Laptop Dell', -90000), { k: 'arbeitsmittel', sure: false });
  a.equal(X.guessTax('REWE', -100), null); a.equal(X.guessTax('Zinsen', -100), null); a.equal(X.guessTax('Zinsen', 100).k, 'kapital');
  const s = st({ tx: [tx('2026-03-01', -90000, 'Laptop'), tx('2026-04-01', -4000, 'Internet'), tx('2026-05-01', -4000, 'Internet')] });
  a.deepEqual(X.taxAsk(s, 2026).map(q => [q.k, q.n]), [['arbeitsmittel', 1], ['telefon', 2]]);
  s.tax.rules.internet = 'telefon'; s.tax.rules.laptop = '';
  a.equal(X.taxAsk(s, 2026).length, 0); a.equal(X.taxYear(s, 2026).sum.telefon, 1600); a.equal(X.taxYear(s, 2026).sum.arbeitsmittel, undefined);
});
test('Teure Arbeitsmittel werden verteilt, Computer nicht', () => {
  const s = st({ tx: [tx('2025-10-10', -156000, 'Schreibtisch', { tax: { k: 'arbeitsmittel', years: 13 } }), tx('2025-10-10', -156000, 'Laptop', { tax: { k: 'arbeitsmittel', years: 1, share: 50 } })] });
  a.equal(X.taxYear(s, 2025).sum.arbeitsmittel, 3000 + 78000); a.equal(X.taxYear(s, 2026).sum.arbeitsmittel, 12000);
  let all = 0; for (let y = 2025; y < 2040; y++) all += (X.taxItems(s, y).arbeitsmittel || []).filter(i => i.x.years === 13).reduce((q, i) => q + i.v, 0); a.equal(all, 156000);
});
test('Gewerkschaft zählt ab 2026 zusätzlich zum Pauschbetrag', () => {
  const s = y => st({ tx: [tx(`${y}-03-01`, -30000, 'IG Metall')] });
  a.equal(X.taxYear(s(2025), 2025).wkPlus, 0); a.equal(X.taxYear(s(2026), 2026).wkPlus, 30000);
});
test('Ganze Rechnung von Hand nachgerechnet', () => {
  /* 45.000 brutto, RV 4.185, KV 3.937,50, PV 1.080, AV 585. Nur Pauschbetrag:
     45.000 - 1.230 = 43.770; - 4.185 - (3.780 + 1.080) - 36 = 34.689 zvE */
  const pay = { month: false, gross: 4500000, lst: 600000, soli: 0, kist: 0, rv: 418500, kv: 393750, pv: 108000, av: 58500 };
  const r = X.taxYear(st({}, { years: { 2026: { pay } } }), 2026);
  a.equal(r.zve, 3468900); const z = (34689 - 17799) / 1e4, est = Math.floor((173.1 * z + 2397) * z + 1034.87);
  a.equal(r.est, est * 100); a.equal(r.refund, 600000 - est * 100);
  /* Handwerker 500 Arbeitskosten: 100 weniger Steuer. Partei 200: 100 weniger. */
  const q = X.taxYear(st({ tx: [tx('2026-03-01', -90000, 'Maler', { tax: { k: 'handwerk', labor: 50000 } }), tx('2026-03-01', -20000, 'Parteibeitrag')] }, { years: { 2026: { pay } } }), 2026);
  a.equal(q.refund - r.refund, 20000);
  /* 200 € Kapitalertragsteuer trotz Erträgen unter 1.000 €: kommt voll zurück. */
  a.equal(X.taxYear(st({}, { years: { 2026: { pay, cap: { gain: 80000, tax: 20000, abroad: false } } } }), 2026).refund - r.refund, 20000);
});
test('Zumutbare Belastung stufenweise', () => { a.equal(X.ownShare(4377000), Math.round(1534000 * .05 + (4377000 - 1534000) * .06)); });
test('Hochrechnung aus einer Monatsabrechnung', () => {
  const r = X.taxYear(st({}, { years: { 2026: { pay: { month: true, n: 12, gross: 375000, lst: 45400 } } } }), 2026);
  a.equal(r.pay.gross, 4500000); a.equal(r.pay.rv, 418500); a.ok(r.pay.guessed); a.equal(r.pay.final, false);
});
test('Beträge nur für die Steuer zählen, ohne eine Ausgabe zu sein', () => {
  const s = st({}, { extra: [{ id: 'e1', date: '2026-05-01', amount: -30000, note: 'Hausmeister', tax: { k: 'haushalt', labor: 20000 } }, { id: 'e2', date: '2025-05-01', amount: -5000, note: 'Buch', tax: { k: 'arbeitsmittel' } }] }), r = X.taxYear(s, 2026);
  a.equal(r.house, 4000); a.equal(r.sum.arbeitsmittel, undefined); a.equal(X.taxYear(s, 2025).sum.arbeitsmittel, 5000); a.equal(C.summary(s, '2026-05', '2026-12-23').spent, 0);
});
test('Unbekanntes Jahr rechnet vorläufig', () => { const p = X.taxParams(2027); a.equal(p.prov, true); a.equal(p.gf, 12348); a.equal(p.frei, '2031-12-31'); });

test('Vermögen: Kontostand rückwärts, Sparplan, Kredit, Ziele', () => {
  const s = st({ goals: [{ id: 'g1', name: 'Urlaub', target: 100000, start: 20000 }], tx: [tx('2026-11-05', -10000, 'Rate', { goal: 'g1' }), tx('2026-12-05', -10000, 'Rate', { goal: 'g1' }), tx('2026-12-07', -5000, 'ETF', { rid: 'r1' }), tx('2026-12-10', -30000, 'Kredit', { rid: 'r2' })] });
  s.settings.balance = { amount: 100000, date: '2026-12-20', ts: 10 };
  s.assets = [{ id: 'd1', name: 'ETF', kind: 'depot', feed: 'r1', vals: [{ d: '2026-11-30', v: 200000 }], paid: { d: '2026-11-30', v: 150000 } }, { id: 's1', name: 'Kredit', kind: 'schuld', feed: 'r2', rate: 6, vals: [{ d: '2026-11-30', v: 300000 }] }];
  a.equal(V.balanceAt(s, '2026-11-30'), 145000); a.equal(V.assetValue(s, s.assets[0], '2026-12-23'), 205000); a.equal(V.assetGain(s, s.assets[0], '2026-12-23'), 50000);
  a.equal(V.assetValue(s, s.assets[1], '2026-12-23'), -(301500 - 30000));
  const sum = l => l.reduce((q, x) => q + x.v, 0);
  a.equal(sum(V.wealthAt(s, '2026-12-23')), 100000 + 40000 + 205000 - 271500);
  a.equal(V.wealthChange(s, '2026-11-30', '2026-12-23'), sum(V.wealthAt(s, '2026-12-23')) - sum(V.wealthAt(s, '2026-11-30')));
});
test('Neu erfasster Posten gilt nicht als Gewinn', () => {
  const s = st({ assets: [{ id: 'a', name: 'A', kind: 'tag', vals: [{ d: '2026-10-31', v: 1000 }, { d: '2026-12-01', v: 1100 }] }, { id: 'b', name: 'B', kind: 'depot', vals: [{ d: '2026-12-02', v: 900000 }] }] });
  a.equal(V.wealthChange(s, '2026-11-30', '2026-12-23'), 100);
});
test('Sicherung: alte ohne Steuer geht, kaputte nicht', () => {
  const old = JSON.parse(JSON.stringify(C.freshState())); delete old.tax; delete old.assets;
  a.deepEqual(C.checkBackup(old).assets, []); a.deepEqual(C.checkBackup(old).tax.trips, []);
  const demo = C.demoState('2026-12-23'); assertSame(C.checkBackup(JSON.parse(JSON.stringify(demo))), demo);
  for (const f of [s => { s.assets[0].kind = 'x'; }, s => { s.assets[0].id = '"><img'; }, s => { s.tax.rules.a = 'x'; }, s => { s.tax.way.land = '<b>'; }, s => { s.tx[0].tax = { k: 'boese' }; }, s => { s.tx[0].docs = [{ id: '../', name: 'a' }]; }, s => { s.tax.trips[0].km = '<i>'; }]) { const s = JSON.parse(JSON.stringify(demo)); f(s); a.throws(() => C.checkBackup(s)); }
});
const assertSame = (x, y) => a.deepEqual(JSON.parse(JSON.stringify(x)), JSON.parse(JSON.stringify(y)));
test('Frühere Jahre: Tarif ohne Sprünge, eigene Pauschalen und Fristen', () => {
  for (const y of [2022, 2023, 2024]) { const p = X.taxParams(y); a.equal(X.incomeTax(p.gf, p), 0); for (const z of [p.gf, p.z2, p.z3, p.z4]) { const d = X.incomeTax(z + 1, p) - X.incomeTax(z, p); a.ok(d >= 0 && d <= 1, `${y} ${z}: ${d}`); } }
  const p = X.taxParams(2022); a.deepEqual([p.wk, p.saver, p.ho * p.hoDays, p.frei], [120000, 80100, 60000, '2026-12-31']); a.deepEqual([X.taxParams(2023).wk, X.taxParams(2023).saver, X.taxParams(2023).ho * X.taxParams(2023).hoDays], [123000, 100000, 126000]);
  const s = st({}, { years: { 2022: { pay: { month: false, gross: 4000000, lst: 600000, rv: 372000, kv: 318000, pv: 61000, av: 48000 } } } }), r = X.taxYear(s, 2022); a.equal(r.pension, Math.round(744000 * .94) - 372000); a.ok(r.refund > 0);
});
test('Nur einen Teil des Jahres gearbeitet, eigener Arbeitsweg für ein Jahr', () => {
  const way = { km: 20, car: true, days: [1, 2, 3, 4, 5], ho: 0, off: 0, land: 'BW', from: '', until: '' }, s = st({}, { way, years: { 2026: { from: '2026-09-01' }, 2024: { way: { ...way, km: 5 } } } });
  const all = X.workDays({ ...s, tax: { ...s.tax, years: {} } }, 2026).all, part = X.workDays(s, 2026).all; a.ok(part > 75 && part < 90 && all > 240, `${part} von ${all}`); a.equal(X.wayOf(s, 2024).km, 5); a.equal(X.wayOf(s, 2025).km, 20);
});
test('Kurze Fragen: nur, was nicht schon in den Daten steht', () => {
  const s = st({ tx: [tx('2026-02-01', -3000, 'Gewerkschaft')] }, { years: { 2026: { q: { spende: 0 } } } }), q = X.openQs(s, 2026).map(x => x.k); a.ok(!q.includes('verband') && !q.includes('spende') && q.includes('weg') && q.includes('umzug')); a.equal(X.openQs(s, 2025).length, X.FRAGEN.length);
  for (const [k, , , act] of X.FRAGEN) a.ok(act || X.TAX[k], k);
});
