const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'); require('./steuer.js'); require('./sonder.js'); const V = require('./vermoegen.js'), D = require('./depot.js'); require('./einblick.js'); require('./lohn.js');
let n = 0; const tr = (t, d, x) => ({ id: 't' + (++n), a: 'e', t, d, v: 0, fee: 0, tax: 0, c: n, ...x }), etf = o => ({ id: 'e', name: 'Welt-ETF', kind: 'depot', art: 'etf', bank: 'Bank A', vals: [{ d: '2025-01-02', v: 100000 }], ...o });
const st = (trades, assets = [etf()], o = {}) => Object.assign(C.freshState(), { trades, assets }, o);
const near = (x, y, d = 1) => a.ok(Math.abs(x - y) <= d, `${x} statt ${y}`);

test('Kauf und Verkauf: der älteste Anteil geht zuerst, Gebühren zählen mit', () => {
  const s = st([tr('kauf', '2025-01-10', { n: 10, v: 100000, fee: 100 }), tr('kauf', '2025-06-10', { n: 10, v: 120000 }), tr('verkauf', '2026-02-01', { n: 15, v: 195000, fee: 150 })]), b = D.book(s, s.assets[0]);
  near(b.units, 5); a.equal(b.cost, 60000); a.equal(b.sales[0].gain, 195000 - 150 - 100100 - 60000); a.equal(b.sales[0].parts.length, 2); a.deepEqual(b.sales[0].parts.map(p => p.free), [true, false]);
  a.equal(D.unitValue(s, s.assets[0], '2026-02-01').v, 65000); a.equal(V.assetValue(s, s.assets[0], '2026-02-01'), 65000);
});
test('Mehr verkauft als gekauft: der Teil ohne Kauf bleibt offen und wird gemeldet', () => {
  const s = st([tr('kauf', '2026-01-10', { n: 5, v: 50000 }), tr('verkauf', '2026-02-01', { n: 8, v: 96000 })]), b = D.book(s, s.assets[0]); near(b.miss, 3); a.equal(b.sales[0].gain, 10000); a.equal(b.units, 0); a.equal(D.capSum(s, 2026).miss, true);
});
test('Wert: Kurs aus dem letzten Eintrag, Sparraten seit dem letzten Kauf zählen als Geld', () => {
  const s = st([tr('kauf', '2026-01-10', { n: 10, v: 100000 })], [etf({ feed: 'r', vals: [{ d: '2026-02-01', v: 110000 }] })], { tx: [{ id: 'x', date: '2026-02-07', amount: -10000, note: 'Sparplan', cat: 'sparen', rid: 'r', c: 1 }, { id: 'y', date: '2026-01-05', amount: -10000, note: 'Sparplan', cat: 'sparen', rid: 'r', c: 1 }] });
  a.equal(V.assetValue(s, s.assets[0], '2026-01-20'), 100000); a.equal(V.assetValue(s, s.assets[0], '2026-02-10'), 120000);
  s.trades.push(tr('kauf', '2026-02-10', { n: .8, v: 10000 })); near(V.assetValue(s, s.assets[0], '2026-02-10'), 135000); a.equal(V.assetGain(s, s.assets[0], '2026-02-10'), 25000);
});
test('Anfangsbestand: Der Wert bleibt nach dem ersten Umsatz gleich', () => {
  const e = etf({ qty: 10, feed: 'r', vals: [{ d: '2026-01-31', v: 90000 }, { d: '2026-03-31', v: 100000 }], paid: { d: '2026-01-31', v: 80000 } }), tx = ['2026-02-07', '2026-04-07'].map((date, i) => ({ id: 'q' + i, date, amount: -5000, note: 'Sparplan', cat: 'sparen', rid: 'r', c: 1 })), s = st([], [e], { tx }), before = V.assetValue(s, e, '2026-04-10');
  const o = D.opening(s, e, '2026-04-12'); a.deepEqual([o.n, o.v, o.d, o.o], [10, 85000, '2026-01-31', '2026-03-31']); s.trades.push(o); a.equal(V.assetValue(s, e, '2026-04-10'), before); a.equal(before, 105000); a.equal(D.opening(s, e, '2026-04-12'), null);
  s.trades.push(tr('kauf', '2026-04-12', { n: .5, v: 5000 })); a.equal(V.assetValue(s, e, '2026-04-12'), 105000);
});
test('Alles verkauft: Der Posten fällt aus dem Vermögen, die Vergangenheit bleibt', () => {
  const s = st([tr('kauf', '2026-01-10', { n: 10, v: 100000 }), tr('verkauf', '2026-05-01', { n: 10, v: 130000 })]); a.equal(V.assetValue(s, s.assets[0], '2026-05-02'), null); a.equal(V.assetValue(s, s.assets[0], '2026-03-01'), 100000); a.equal(V.wealthAt(s, '2026-05-02').length, 0);
});
test('Rendite im Jahr: 10 Prozent bleiben 10 Prozent', () => {
  near(D.irr([{ d: '2025-01-01', v: 100000 }], 110000, '2026-01-01') * 100, 10, .01); near(D.irr([{ d: '2024-01-01', v: 100000 }, { d: '2025-01-01', v: 100000 }], 231000, '2026-01-01') * 100, 10, .05); a.equal(D.irr([], 0, '2026-01-01'), null);
  const s = st([tr('kauf', '2025-01-01', { n: 10, v: 100000 })], [etf({ vals: [{ d: '2026-01-01', v: 105000 }] })]); near(D.depotSum(s, '2026-01-01').irr * 100, 5, .01); a.equal(D.depotSum(s, '2025-06-01').irr, null);
});
test('Töpfe: Aktienverluste nur gegen Aktiengewinne, der Rest gegen alles', () => {
  a.deepEqual(D.pots(-50000, 80000), { base: 80000, left: { aktie: 50000, sonst: 0 } }); a.deepEqual(D.pots(80000, -50000), { base: 30000, left: { aktie: 0, sonst: 0 } }); a.deepEqual(D.pots(20000, 0, { aktie: 50000, sonst: 0 }), { base: 0, left: { aktie: 30000, sonst: 0 } });
});
test('Kapitalerträge: Teilfreistellung, Pauschbetrag, Verlustvortrag, zu viel einbehalten', () => {
  const ak = { id: 'k', name: 'Siemens', kind: 'depot', art: 'aktie', bank: 'Bank B', vals: [{ d: '2025-01-02', v: 1 }] }, s = st([tr('kauf', '2025-01-10', { n: 10, v: 1000000 }), tr('div', '2026-03-01', { v: 100000, tax: 5000 }), tr('verkauf', '2026-04-01', { n: 10, v: 1200000 }), tr('kauf', '2025-01-10', { a: 'k', n: 10, v: 100000 }), tr('verkauf', '2025-05-10', { a: 'k', n: 5, v: 30000 }), tr('verkauf', '2026-05-10', { a: 'k', n: 5, v: 60000 }), tr('div', '2026-05-01', { a: 'k', v: 5000 })], [etf(), ak]);
  const x = D.capSum(s, 2025), r = D.capSum(s, 2026); a.equal(x.left.aktie, 20000); a.equal(r.sonst, 70000 + 140000 + 5000); a.equal(r.aktie, 10000); a.equal(r.left.aktie, 10000); a.equal(r.base, 215000); a.equal(r.used, 100000); a.equal(r.due, Math.round(115000 * .26375)); a.equal(r.open, r.due - 5000);
  a.deepEqual(D.capFor(s, 2026), { gain: 215000, tax: 5000, abroad: false, auto: true }); s.tax.years[2026] = { cap: { gain: 1, tax: 0, abroad: false } }; a.equal(D.capFor(s, 2026).gain, 1);
  s.tax.years[2026].pot = { aktie: 0, sonst: 0 }; a.equal(D.capSum(s, 2026).left.aktie, 0); a.equal(D.capFor(st([]), 2026), null);
});
test('Steuersatz mit Kirchensteuer', () => { near(D.capRate() * 1e5, 26375, .01); near(D.capRate(.09) * 1e5, 27995, 1); near(D.capRate(.08) * 1e5, 27819, 1); });
test('Vorabpauschale: Basisertrag, Deckel beim Wertzuwachs, Kauf im Jahr zählt je Monat', () => {
  const s = st([tr('kauf', '2024-01-10', { n: 10, v: 1000000 })], [etf({ vals: [{ d: '2025-01-01', v: 1000000 }, { d: '2025-12-31', v: 1100000 }] })]); a.equal(D.vorab(s, s.assets[0], 2025, '2026-01-02').v, Math.round(1000000 * .0253 * .7)); a.equal(D.vorab(s, s.assets[0], 2025, '2026-01-02').net, Math.round(17710 * .7));
  s.assets[0].vals[1].v = 1005000; a.equal(D.vorab(s, s.assets[0], 2025, '2026-01-02').v, 5000); s.assets[0].vals[1].v = 900000; a.equal(D.vorab(s, s.assets[0], 2025, '2026-01-02').v, 0);
  const q = st([tr('kauf', '2025-07-10', { n: 10, v: 1000000 })], [etf({ vals: [{ d: '2025-12-31', v: 1100000 }] })]); a.equal(D.vorab(q, q.assets[0], 2025, '2026-01-02').v, Math.round(1000000 * .0253 * .7 / 2)); a.equal(D.vorab(s, s.assets[0], 2031, '2032-01-02'), null);
  /* Schon versteuerte Vorabpauschalen mindern den Gewinn beim Verkauf. */
  const v = st([tr('kauf', '2024-01-10', { n: 10, v: 1000000 }), tr('vorab', '2025-01-02', { v: 20000 }), tr('verkauf', '2025-03-01', { n: 5, v: 600000 })]), e = D.capSum(v, 2025).ev; a.deepEqual(e.map(x => x.net), [14000, Math.round((100000 - 10000) * .7)]);
});
test('Rest des Pauschbetrags: so viele Anteile füllen ihn', () => {
  const s = st([tr('kauf', '2024-01-10', { n: 10, v: 100000 }), tr('kauf', '2025-01-10', { n: 10, v: 150000 })], [etf({ vals: [{ d: '2026-01-01', v: 400000 }] })]), r = D.fillRest(s, s.assets[0], '2026-01-02', 35000); near(r.n, 5, 1e-9); a.equal(r.v, 100000); a.equal(r.all, false); a.equal(D.fillRest(s, s.assets[0], '2026-01-02', 9e6).all, true);
});
test('Freistellungsaufträge: genutzt, Vorschlag ergibt den ganzen Pauschbetrag', () => {
  const tg = { id: 'g', name: 'Tagesgeld', kind: 'tag', bank: 'Bank B', vals: [{ d: '2026-01-01', v: 1000000 }] }, s = st([tr('kauf', '2025-01-10', { n: 10, v: 100000 }), tr('div', '2026-03-01', { v: 20000 }), tr('zins', '2026-06-01', { a: 'g', v: 30000 })], [etf(), tg], { fsa: [{ b: 'Bank A', v: 50000 }, { b: 'Bank B', v: 20000 }] }), o = D.orders(s, 2026, '2026-12-01'), by = Object.fromEntries(o.l.map(x => [x.b, x]));
  a.equal(by['Bank A'].used, 14000); a.equal(by['Bank B'].used, 20000); a.equal(by['Bank B'].miss, 10000); a.equal(o.l.reduce((t, x) => t + x.tip, 0), 100000); a.equal(o.over, 0); a.ok(by['Bank B'].tip > by['Bank A'].tip);
});
test('Krypto: nach einem Jahr steuerfrei, sonst Freigrenze', () => {
  const k = { id: 'k', name: 'Bitcoin', kind: 'krypto', vals: [{ d: '2026-01-01', v: 1 }] }, s = st([tr('kauf', '2024-05-01', { a: 'k', n: 1, v: 100000 }), tr('kauf', '2026-02-01', { a: 'k', n: 1, v: 200000 }), tr('verkauf', '2026-04-01', { a: 'k', n: 1.5, v: 450000 })], [k]), r = D.coinYear(s, 2026, '2026-05-01');
  a.equal(r.free, 200000); a.equal(r.gain, 50000); a.equal(r.tax, 0); a.equal(r.lots.length, 1); a.equal(r.lots[0].on, '2027-02-02'); a.equal(r.rest, 49999); a.equal(D.capSum(s, 2026).ev.length, 0);
  s.trades.push(tr('verkauf', '2026-04-02', { a: 'k', n: .5, v: 160000 })); a.equal(D.coinYear(s, 2026, '2026-05-01').tax, 110000);
});
test('Verteilung und Verlauf', () => {
  const s = st([tr('kauf', '2025-01-10', { n: 10, v: 300000 })], [etf(), { id: 'k', name: 'Bitcoin', kind: 'krypto', vals: [{ d: '2025-02-01', v: 100000 }] }]); a.deepEqual(D.spread(s, '2025-03-01', D.bankOf), [['Bank A', 300000, .75], ['Ohne Bank', 100000, .25]]);
  const l = D.depotLine(s, '2025-06-01'); a.equal(l.at(-1).v, 400000); a.equal(l.at(-1).in, 400000); a.ok(l.length > 10);
});
test('Von den Erträgen leben', () => { const r = D.freedom(1000000, 50000, 200000, 5, 4); a.equal(r.goal, 60000000); a.ok(r.months > 400 && r.months < 480, String(r.months)); a.equal(r.now, 3333); a.equal(D.freedom(0, 0, 200000, 0, 4).months, null); });
test('Sicherung: Umsätze und Aufträge bleiben, Unsinn fällt auf', () => {
  const s = { ...st([tr('kauf', '2025-01-10', { n: 1.5, v: 100 })]), fsa: [{ b: 'Bank A', v: 100000 }, { b: 5, v: 1 }] }, f = o => C.checkBackup(JSON.parse(JSON.stringify({ ...s, ...o })));
  const r = f({}); a.equal(r.trades.length, 1); a.deepEqual(r.fsa, [{ b: 'Bank A', v: 100000 }]); a.equal(f({ trades: [{ ...s.trades[0], a: 'weg' }] }).trades.length, 0); for (const x of [{ t: 'x' }, { d: '2025-13-01' }, { n: 0 }, { v: 1.5 }, { id: '"><b' }, { v: -5 }]) a.throws(() => f({ trades: [{ ...s.trades[0], ...x }] }));
  const old = JSON.parse(JSON.stringify(s)); delete old.trades; delete old.fsa; a.deepEqual([C.checkBackup(old).trades, C.checkBackup(old).fsa], [[], []]);
});

test('Verlauf: vor dem ersten Kauf steckt kein Geld drin', () => {
  const s = C.freshState(); s.assets = [{ id: 'a', name: 'A', kind: 'depot', paid: { d: '2026-06-01', v: 80000 }, vals: [{ d: '2026-06-01', v: 90000 }] }, { id: 'b', name: 'B', kind: 'depot', vals: [{ d: '2026-01-10', v: 50000 }] }];
  a.equal(D.putIn(s, s.assets[0], '2026-03-01'), 0); a.equal(D.putIn(s, s.assets[0], '2026-07-01'), 80000);
  s.trades = [{ id: 't', a: 'a', t: 'kauf', d: '2026-06-01', n: 8, v: 80000, fee: 0, tax: 0, o: '2026-06-01', c: 0 }];
  a.equal(D.putIn(s, s.assets[0], '2026-03-01'), 0); a.equal(D.putIn(s, s.assets[0], '2026-07-01'), 80000);
});
