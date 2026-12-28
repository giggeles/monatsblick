const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'), X = require('./steuer.js'); require('./sonder.js'); require('./lohn.js'); require('./depot.js'); require('./vermoegen.js'); const L = require('./lesen.js'), E = require('./einblick.js');
const T = '2026-12-28', st = (o = {}) => Object.assign(C.freshState(), o), tx = (id, date, amount, note, cat, x) => ({ id, date, amount, note, cat, c: 1, ...x }), row = (date, amount, note, raw = note) => ({ date, amount, note, raw }), O = { end: null, to: T };

test('Rückgabe findet ihren Kauf, ganz oder zum Teil, auch bei unbekannten Läden', () => {
  const s = st({ tx: [tx('z', '2026-12-13', -7430, 'Zalando', 'shopping'), tx('f', '2026-11-20', -8000, 'Fahrrad Huber', 'freizeit'), tx('alt', '2026-05-02', -7430, 'Zalando', 'shopping')] });
  const r = L.matchRows(s, [row('2026-12-22', 2990, 'Zalando'), row('2026-12-23', 8000, 'Fahrrad Huber')], T); a.deepEqual(r.map(x => [x.of?.tx, x.cat]), [['z', 'shopping'], ['f', 'freizeit']]);
  L.applyRows(s, O, r); a.equal(C.backSum(s, 'z'), 2990); a.equal(C.backSum(s, 'f'), 8000); a.equal(s.tx.find(t => t.of === 'f').cat, 'freizeit'); a.equal(C.summary(s, '2026-12', T).income, 0);
  a.equal(C.checkBackup(JSON.parse(JSON.stringify(s))).tx.filter(t => t.of).length, 2);
});
test('Nicht mehr zurück als bezahlt, jeder Kauf nur einmal ganz', () => {
  const s = st({ tx: [tx('z', '2026-12-13', -5000, 'Zalando', 'shopping')] }), r = L.matchRows(s, [row('2026-12-20', 3000, 'Zalando'), row('2026-12-21', 3000, 'Zalando')], T);
  a.deepEqual(r.map(x => !!x.of), [true, false]); a.equal(L.matchRows(s, [row('2026-12-20', 9000, 'Zalando')], T)[0].of, undefined);
});
test('Kauf und Rückgabe stehen auf demselben Auszug', () => {
  const s = st(), r = L.matchRows(s, [row('2026-12-20', 1999, 'Amazon'), row('2026-12-10', -1999, 'Amazon')], T); a.deepEqual(r[0].of, { row: 1 });
  r[1].cat = 'geschenke' in C.CATS ? 'geschenke' : 'freizeit'; r[1].own = true; L.applyRows(s, O, r); const buy = s.tx.find(t => t.amount < 0), back = s.tx.find(t => t.amount > 0); a.equal(back.of, buy.id); a.equal(back.cat, buy.cat);
  const s2 = st(), q = L.matchRows(s2, [row('2026-12-20', 1999, 'Amazon'), row('2026-12-10', -1999, 'Amazon')], T); q[1].on = false; L.applyRows(s2, O, q); a.equal(s2.tx.length, 1); a.equal(s2.tx[0].of, undefined);
});
test('Kein Kauf dahinter: Gehalt, Finanzamt, Freunde mit anderem Betrag, zu alt, zu neu', () => {
  const s = st({ tx: [tx('l', '2026-12-10', -5000, 'Lea Müller', 'sonst'), tx('f', '2026-12-01', -12000, 'Finanzamt Mannheim', 'sonst'), tx('r', '2026-12-05', -3999, 'Internet', 'netz', { rid: 'x' }), tx('b', '2026-07-01', -5990, 'Buchladen Vogel', 'freizeit'), tx('c', '2026-12-10', -900, 'Café Rosa', 'essen')], rules: { 'verein nord': 'einnahme' } });
  const of = (...x) => L.matchRows(s, [row(...x)], T)[0].of; a.equal(of('2026-12-20', 2000, 'Lea Müller'), undefined); a.equal(of('2026-12-20', 12000, 'Finanzamt Mannheim'), undefined); a.equal(of('2026-12-20', 3999, 'Internet'), undefined); a.equal(of('2026-12-20', 5990, 'Buchladen Vogel'), undefined);
  a.equal(of('2026-12-08', 900, 'Café Rosa'), undefined); a.equal(of('2026-12-20', 900, 'Café Lotte'), undefined); a.equal(of('2026-12-20', 248000, 'Gehalt', 'Lohn Dezember'), undefined); a.deepEqual(of('2026-12-20', 500, 'Café Rosa', 'Café Rosa Gutschrift Retoure'), { tx: 'c' });
  s.tx.push(tx('v', '2026-12-10', -3000, 'Verein Nord', 'freizeit')); a.equal(of('2026-12-20', 3000, 'Verein Nord'), undefined);
});
test('Wer eine Einnahme wählt, bekommt eine Einnahme', () => {
  const s = st({ tx: [tx('z', '2026-12-13', -7430, 'Zalando', 'shopping')] }), r = L.matchRows(s, [row('2026-12-22', 2990, 'Zalando')], T); r[0].cat = 'einnahme'; r[0].own = true; L.applyRows(s, O, r); a.equal(s.tx.at(-1).of, undefined); a.equal(s.tx.at(-1).cat, 'einnahme');
});
test('Zurückgegebenes zählt nicht für die Steuer, auch nicht im nächsten Jahr', () => {
  const s = st({ tx: [tx('m', '2026-11-09', -23900, 'Monitor', 'shopping', { tax: { k: 'arbeitsmittel' } }), tx('m2', '2026-11-20', -10000, 'Tastatur', 'shopping', { tax: { k: 'arbeitsmittel' } }), tx('r', '2027-01-04', 23900, 'Monitor', 'shopping', { of: 'm' }), tx('r2', '2026-12-04', 4000, 'Tastatur', 'shopping', { of: 'm2' })] });
  a.equal(X.taxYear(s, 2026).sum.arbeitsmittel, 6000); a.deepEqual(X.taxItems(s, 2026).arbeitsmittel.map(i => [i.t.id, i.v]), [['m2', 6000]]);
  const q = st({ tx: [tx('l', '2026-11-09', -90000, 'Laptop', 'shopping'), tx('b', '2026-11-19', 90000, 'Laptop', 'shopping', { of: 'l' })] }); a.equal(X.taxAsk(q, 2026).length, 0); q.tx[1].amount = 10000; a.deepEqual(X.taxAsk(q, 2026).map(x => [x.k, x.n, x.sum]), [['arbeitsmittel', 1, 80000]]);
});
test('Rückgaben zählen im Einblick nicht als Einkauf', () => {
  const s = st({ tx: [tx('z', '2026-12-13', -7430, 'Zalando', 'shopping'), tx('r', '2026-12-20', 2990, 'Zalando', 'shopping', { of: 'z' })] }); a.deepEqual(E.shops(s, '2026-12-01', '2026-12-31').map(x => [x.sum, x.n]), [[4440, 1]]);
});
test('Eine Frist, die bald ausläuft, wird gemeldet', () => {
  const pay = { month: false, gross: 3000000, lst: 420000, soli: 0, kist: 0 }, s = st(); s.tax.years[2022] = { pay }; s.tax.years[2023] = { pay };
  const l = X.taxEnding(s, T); a.deepEqual(l.map(x => [x.y, x.left, x.frei]), [[2022, 3, '2026-12-31']]); a.ok(l[0].refund > 2000); a.deepEqual(X.taxEnding(s, '2026-10-20'), []); a.deepEqual(X.taxEnding(s, '2027-01-02'), []);
  s.tax.years[2022].done = true; a.deepEqual(X.taxEnding(s, T), []);
  /* Noch nichts eingetragen: nachfragen. Bringt die Erklärung nichts, bleibt es still. */
  s.tax.years[2022] = {}; a.deepEqual(X.taxEnding(s, T).map(x => [x.y, x.refund]), [[2022, null]]); a.deepEqual(X.taxEnding(st(), '2027-12-01').map(x => x.y), [2023]);
  s.tax.years[2022] = { pay: { month: false, gross: 900000, lst: 0, soli: 0, kist: 0 } }; a.deepEqual(X.taxEnding(s, T), []);
});
test('Beim Eintragen schlägt die App den passenden Kauf vor', () => {
  const s = st({ tx: [tx('z', '2026-12-13', -7430, 'Zalando', 'shopping'), tx('y', '2026-12-20', -2990, 'Zalando', 'shopping'), tx('b', '2026-12-21', -500, 'Bäckerei Nord', 'essen'), tx('a', '2025-11-01', -9900, 'Zalando', 'shopping'), tx('p', '2026-12-01', -9900, 'Zalando', 'sparen')] });
  const ids = o => C.buysFor(s, { date: T, ...o }, L.sameShop).map(x => x.t.id);
  a.deepEqual(ids({ note: 'zalando', amount: 7430 }), ['z', 'y']); a.deepEqual(ids({ note: 'Zalando', amount: 2990 }), ['y', 'z']); a.deepEqual(ids({ note: 'Zalando', amount: 5000 }), ['z', 'y']); a.deepEqual(ids({}), ['b', 'y', 'z']); a.deepEqual(ids({ note: 'Zalando', date: '2026-12-15' }), ['z']); a.deepEqual(ids({ note: 'Unbekannt' }), []);
  s.tx.push(tx('r', '2026-12-22', 7430, 'Zalando', 'shopping', { of: 'z' })); a.deepEqual(ids({ note: 'Zalando' }), ['y']); a.deepEqual(ids({ note: 'Zalando', self: 'r', amount: 7430 }), ['z', 'y']);
});
test('Wechselt der Kauf die Kategorie, zieht die Rückgabe mit', () => {
  const s = st({ tx: [tx('z', '2026-12-13', -7430, 'Zalando', 'shopping'), tx('r', '2026-12-20', 2990, 'Zalando', 'shopping', { of: 'z' }), tx('q', '2026-12-10', -900, 'Otto', 'shopping'), tx('w', '2026-12-11', 400, 'Otto', 'freizeit', { of: 'q' }), tx('x', '2026-12-12', 100, 'Weg', 'sonst', { of: 'fehlt' })] });
  const was = C.catsNow(s); s.tx[0].cat = 'freizeit'; C.alignBacks(s, was); a.deepEqual(s.tx.map(t => t.cat), ['freizeit', 'freizeit', 'shopping', 'freizeit', 'sonst']);
});
