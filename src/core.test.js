const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'); require('./steuer.js'); require('./vermoegen.js'); require('./einblick.js'); require('./sonder.js'); require('./lohn.js');
const T = '2026-12-23';
const st = o => Object.assign(C.freshState(), o);
const tx = (date, amount, note, cat, x) => ({ id: 'a' + Math.random().toString(36).slice(2), date, amount, note, cat, c: 5, ...x });
const rec = o => ({ id: 'r1', name: 'Miete', amount: -80000, cat: 'wohnen', freq: 'm1', day: 1, next: '2026-12-01', ...o });

test('Beträge in deutscher Schreibweise', () => {
  for (const [s, v] of [['12,50', 1250], ['12.50', 1250], ['1.234,56', 123456], ['1.234', 123400], ['5', 500], ['0,1', 10], ['19,99 €', 1999], ['abc', null], ['', null], ['0', null], ['1,2,3', null]]) a.equal(C.parseAmount(s), v, s);
});
test('Schnelleingabe', () => {
  const q = s => { const r = C.parseQuick(s, T); return [r.amount, r.note, r.date, r.freq]; };
  a.deepEqual(q('12,50 Rewe gestern'), [1250, 'Rewe', '2026-12-22', null]);
  a.deepEqual(q('Rewe 12 Euro 50'), [1250, 'Rewe', null, null]);
  a.deepEqual(q('Netflix 13,99 monatlich'), [1399, 'Netflix', null, 'm1']);
  a.deepEqual(q('Tanken 60 am 3.12.'), [6000, 'Tanken', '2026-12-03', null]);
  a.deepEqual(q('Kino 9 28.12.'), [900, 'Kino', '2025-12-28', null]);
  a.deepEqual(q('Miete 1.050,00'), [105000, 'Miete', null, null]);
  a.deepEqual(q('7 Eleven 5'), [500, '7 Eleven', null, null]);
  a.deepEqual(q('Rewe'), [null, 'Rewe', null, null]);
  a.equal(C.parseQuick('+20 Oma', T).plus, true);
});
test('Kategorie: Stichwort, gelernt, kein Fehltreffer', () => {
  a.equal(C.guessCat('REWE Markt'), 'lebensmittel');
  a.equal(C.guessCat('Amazon Prime'), 'abos');
  a.equal(C.guessCat('Barbara'), null);
  a.equal(C.guessCat('constructor'), null);
  a.equal(C.guessCat('Rewe', { rewe: 'sonst' }), 'sonst');
});
test('Monatsletzter bleibt Monatsletzter', () => {
  a.equal(C.advance('2027-01-31', 'm1', 31), '2027-02-28');
  a.equal(C.advance('2027-02-28', 'm1', 31), '2027-03-31');
  a.equal(C.advance('2026-12-28', 'w1', 28), '2027-01-04');
});
test('Fällige Zahlungen werden nachgeholt, aber nie doppelt', () => {
  const s = st({ rec: [rec({ next: '2026-10-01' })] });
  a.equal(C.postDue(s, T), 3); a.equal(C.postDue(s, T), 0);
  a.equal(s.rec[0].next, '2027-01-01');
  s.tx.pop(); a.equal(C.postDue(s, T), 0);
});
test('Beendeter Vertrag bucht nicht weiter', () => {
  const s = st({ rec: [rec({ next: '2026-10-01', until: '2026-11-15' })] });
  a.equal(C.postDue(s, T), 2); a.equal(C.upcoming(s, T, '2027-12-31').length, 0);
});
test('Frei verfügbar', () => {
  const s = st({ rec: [rec({ next: '2026-12-28', amount: -5000 }), rec({ id: 'r2', cat: 'gehalt', amount: 200000, next: '2026-12-30', day: 30 })],
    tx: [tx('2026-12-01', -80000, 'Miete', 'wohnen', { rid: 'x' }), tx('2026-12-05', -10000, 'Rewe', 'lebensmittel'), tx('2026-12-06', 1000, 'Pfand', 'lebensmittel'), tx('2026-12-07', -15000, 'ETF', 'sparen'), tx('2026-11-30', -99999, 'alt', 'sonst')] });
  const m = C.summary(s, '2026-12', T);
  a.equal(m.free, 200000 - 5000 - 80000 - 9000 - 15000); a.equal(m.daysLeft, 9); a.equal(m.cats.lebensmittel, 9000);
});
test('Monat ab Gehaltstag', () => {
  a.deepEqual(C.period('2026-12', 27), { from: '2026-11-27', to: '2026-12-26' });
  a.equal(C.periodOf('2026-12-27', 27), '2027-01'); a.equal(C.periodOf('2026-12-26', 27), '2026-12');
  a.equal(C.periodOf('2026-12-04', 5), '2026-11'); a.equal(C.periodOf('2026-12-31', 1), '2026-12');
});
test('Kontostand zählt nur, was danach kommt', () => {
  const s = st({ tx: [tx('2026-12-20', -100, 'a', 'sonst', { c: 99 }), tx('2026-12-22', -200, 'b', 'sonst', { c: 1 }), tx('2026-12-22', -300, 'c', 'sonst', { c: 99 }), tx('2026-12-23', -400, 'd', 'sonst'), tx('2026-12-30', -500, 'e', 'sonst')] });
  s.settings.balance = { amount: 10000, date: '2026-12-22', ts: 50 };
  a.equal(C.balanceNow(s, T), 9300);
});
test('Abo-Erkennung', () => {
  const s = st({ tx: [tx('2026-10-08', -1099, 'Spotify', 'abos'), tx('2026-11-08', -1099, 'Spotify', 'abos'), tx('2026-12-08', -1199, 'Spotify', 'abos'),
    tx('2026-11-02', -4000, 'Rewe', 'lebensmittel'), tx('2026-12-02', -4100, 'Rewe', 'lebensmittel')] });
  const d = C.detect(s); a.equal(d.length, 1); a.equal(d[0].freq, 'm1'); a.equal(d[0].next, '2027-01-08'); a.equal(d[0].amount, -1199);
  s.dismissed['abo:spotify'] = 1; a.equal(C.detect(s).length, 0);
});
test('Kündigungsfrist und Budgetwarnung', () => {
  const s = st({ rec: [rec({ next: '2027-01-01', end: '2027-02-10', notice: 1 })], budgets: { essen: 5000 }, tx: [tx('2026-12-10', -6000, 'x', 'essen')] });
  a.equal(C.cancelBy(s.rec[0], T).by, '2027-01-10');
  a.deepEqual(C.cancelBy({ end: '2026-06-30', notice: 1, renew: 12 }, T), { end: '2027-06-30', by: '2027-05-30' });
  a.deepEqual(C.hints(s, T).map(h => h.type), ['frist', 'over']);
});
test('Sparziel', () => {
  const s = st({ goals: [{ id: 'g1', name: 'x', target: 100000, start: 20000 }], rec: [rec({ goal: 'g1', cat: 'sparen', amount: -30000, next: '2027-01-01' })], tx: [tx('2026-12-01', -30000, 'x', 'sparen', { goal: 'g1' })] });
  const g = C.goalInfo(s, s.goals[0], T); a.equal(g.saved, 50000); a.equal(g.done, '2027-02-01');
});
test('Sicherung: hin und zurück, Kaputtes wird abgelehnt', () => {
  const d = C.demoState(T); a.deepEqual(C.checkBackup(JSON.parse(JSON.stringify(d))), d);
  for (const bad of [null, {}, { ...d, tx: [{ id: '"><img', date: T, amount: 1, cat: 'sonst', note: '' }] }, { ...d, rec: [{ id: 'a', freq: 'zz' }] }]) a.throws(() => C.checkBackup(bad));
});
test('Beispieldaten an jedem Tag des Jahres schlüssig', () => {
  for (let i = 0; i < 366; i++) { const t = C.addDays('2027-01-01', i), d = C.demoState(t); a.ok(d.tx.every(x => C.validIso(x.date) && x.date <= t)); C.hints(d, t); }
});
test('Vorschau erkennt ein Konto im Minus', () => {
  const s = st({ rec: [rec({ next: '2027-01-01' })] }); s.settings.balance = { amount: 50000, date: T, ts: 1 };
  a.equal(C.forecast(s, T).low.b, -110000); a.deepEqual(C.hints(s, T).map(h => [h.type, h.date]), [['minus', '2027-01-01']]);
});
