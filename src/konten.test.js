const { test } = require('node:test'), a = require('node:assert/strict'), C = require('./core.js');
for (const f of ['steuer', 'sonder', 'vermoegen', 'einblick', 'lesen', 'lohn', 'vertrag']) Object.assign(globalThis, require(`./${f}.js`));
const T = '2026-12-23', tx = (date, amount, x = {}) => ({ id: C.uid(), date, amount, note: 'X', cat: 'sonst', c: 2, ...x });
const base = () => { const s = C.freshState(); s.settings.balance = { amount: 100000, date: '2026-12-01', ts: 1 }; s.assets = [{ id: 'bar1', name: 'Bargeld', kind: 'bar', vals: [{ d: '2026-12-01', v: 5000, t: 1 }] }]; return s; };
const pay = (day, x = {}) => ({ id: 'g1', name: 'Gehalt', amount: 248000, cat: 'gehalt', freq: 'm1', day, next: `2027-01-${C.pad(Math.min(day, 31))}`, ...x });

test('Umbuchung verschiebt Geld, ohne Einnahme oder Ausgabe zu sein', () => {
  const s = base(); s.moves = [{ id: 'm1', date: '2026-12-10', amount: 6000, from: null, to: 'bar1', note: '', c: 2 }]; s.tx = [tx('2026-12-11', -800, { acc: 'bar1' }), tx('2026-12-12', -2000)];
  a.equal(C.balanceNow(s, T), 92000); a.equal(assetValue(s, s.assets[0], T), 10200); a.equal(balanceAt(s, '2026-12-09'), 100000);
  const m = C.summary(s, '2026-12', T); a.deepEqual([m.spent, m.income], [2800, 0]); a.equal(total(wealthAt(s, T)), 102200);
});
test('Buchung am Tag des Abgleichs zählt nur, wenn sie danach kam', () => {
  const s = base(); s.assets[0].vals = [{ d: T, v: 3000, t: 50 }]; s.tx = [tx(T, -500, { acc: 'bar1', c: 40 }), tx(T, -700, { acc: 'bar1', c: 60 })]; a.equal(assetValue(s, s.assets[0], T), 2300);
});
test('Neu angelegtes Bargeld macht das Vermögen nicht kleiner', () => {
  const s = base(); s.assets[0].vals = [{ d: '2026-12-10', v: 0, t: 0 }]; s.moves = [{ id: 'm1', date: '2026-12-10', amount: 6000, from: null, to: 'bar1', note: '', c: 2 }]; s.tx = [tx('2026-11-20', -100)];
  a.equal(wealthChange(s, '2026-12-05', T), 0);
});
test('Vertrag über ein anderes Konto bucht dort und fehlt in der Vorschau des Girokontos', () => {
  const s = base(); s.rec = [{ id: 'r1', name: 'Zeitung', amount: -1000, cat: 'abos', freq: 'm1', day: 20, next: '2026-12-20', acc: 'bar1' }]; C.postDue(s, T); a.equal(s.tx[0].acc, 'bar1'); a.equal(C.forecast(s, T).low.b, 100000);
});
test('„bar“ am Ende heißt Bargeld, das letzte Konto wird gemerkt', () => {
  const s = base(); a.deepEqual(C.payWith(s, 'Bäcker bar'), { note: 'Bäcker', acc: 'bar1' }); a.equal(C.payWith(s, 'Rote Bar').acc, null); a.equal(C.payWith(s, 'bar').acc, null); a.equal(C.payWith(C.freshState(), 'Bäcker bar').note, 'Bäcker bar');
  s.tx = [tx('2026-12-02', -300, { note: 'Markt', acc: 'bar1' })]; a.equal(C.lastAcc(s, 'markt'), 'bar1'); s.tx.push(tx('2026-12-05', -300, { note: 'Markt' })); a.equal(C.lastAcc(s, 'Markt'), null);
  a.deepEqual(parseLines('8 Bäcker bar', T, s).map(x => [x.note, x.acc, x.cat]), [['Bäcker', 'bar1', 'lebensmittel']]);
});

test('Monat beginnt mit dem echten Gehalt, Lücken und Überschneidungen gibt es nicht', () => {
  const s = C.freshState(); s.settings.startDay = 28; s.rec = [pay(30)]; s.tx = [tx('2026-10-30', 248000, { cat: 'gehalt', rid: 'g1' }), tx('2026-11-27', 248000, { cat: 'gehalt', rid: 'g1' }), tx('2026-11-27', 90000, { cat: 'gehalt', bonus: { k: 'weihnacht' } })];
  const st = C.startOf(s); a.deepEqual(C.period('2026-12', st), { from: '2026-11-27', to: '2026-12-29' }); a.deepEqual(C.period('2026-11', st), { from: '2026-10-30', to: '2026-11-26' });
  for (let d = '2026-09-01'; d < '2027-04-01'; d = C.addDays(d, 1)) { const p = C.period(C.periodOf(d, st), st); a.ok(d >= p.from && d <= p.to, d); }
  a.equal(C.periodOf('2026-11-27', st), '2026-12'); a.equal(C.periodOf('2026-11-26', st), '2026-11');
});
test('Gehalt am Ersten, das schon im Vormonat kommt, zählt zum neuen Monat', () => {
  const s = C.freshState(); s.rec = [pay(1, { next: '2027-01-01', wd: 'vor' })]; s.tx = [tx('2026-12-01', 248000, { cat: 'gehalt', rid: 'g1' })];
  a.deepEqual(C.period('2026-12', C.startOf(s)), { from: '2026-12-01', to: '2026-12-30' }); C.postDue(s, '2026-12-31'); a.equal(s.tx.at(-1).date, '2026-12-31'); a.equal(s.rec[0].next, '2027-02-01'); a.equal(C.periodOf('2026-12-31', C.startOf(s)), '2027-01');
  a.equal(C.summary(s, '2027-01', '2026-12-31').income, 248000); a.equal(C.summary(s, '2026-12', '2026-12-31').income, 248000);
});
test('Fester Tag bleibt fest, wenn so gewählt oder wenn er vom Gehaltstag abweicht', () => {
  const s = C.freshState(); s.rec = [pay(27)]; a.equal(C.startOf(s), 1); s.settings.startDay = 27; a.equal(typeof C.startOf(s), 'object'); s.settings.payday = false; a.equal(C.startOf(s), 27); s.settings.payday = true; s.settings.startDay = 1; a.equal(typeof C.startOf(s), 'object'); s.rec = []; a.equal(C.startOf(s), 1);
});
test('Bankfeiertage', () => {
  a.equal(C.dueOn({ wd: 'vor' }, '2026-04-06'), '2026-04-02'); a.equal(C.dueOn({ wd: 'nach' }, '2026-04-03'), '2026-04-07'); a.equal(C.dueOn({}, '2026-04-05'), '2026-04-05'); a.equal(C.dueOn({ wd: 'vor' }, '2026-12-26'), '2026-12-24');
});
test('Budgets reservieren nur, was nicht schon als Vertrag abgezogen ist', () => {
  const s = C.freshState(); s.budgets = { abos: 3000, essen: 5000 }; s.rec = [{ id: 'r1', name: 'Netflix', amount: -1399, cat: 'abos', freq: 'm1', day: 27, next: '2026-12-27' }]; s.tx = [tx('2026-12-03', -6000, { cat: 'essen' })]; a.equal(reservedOf(s, '2026-12', T), 1601);
});

test('Kontoauszug je Konto: Abhebung wird Umbuchung und beim zweiten Auszug erkannt', () => {
  const s = base(), rows = [{ date: '2026-12-10', amount: -5000, note: 'Bargeld', raw: 'Geldautomat' }, { date: '2026-12-11', amount: -1000, note: 'Lidl', raw: '' }], o = { from: '2026-12-01', to: '2026-12-12', end: 94000, diff: 0 };
  const m = matchRows(s, rows, T); a.deepEqual(m.map(r => r.cat), ['>bar1', 'lebensmittel']); a.equal(applyRows(s, o, m, 99), 2); a.equal(s.moves.length, 1); a.equal(s.tx.length, 1); a.equal(C.balanceNow(s, T), 94000); a.equal(assetValue(s, s.assets[0], T), 10000);
  a.deepEqual(matchRows(s, rows, T).map(r => r.st), ['da', 'da']);
  /* Dieselben Zeilen auf einem anderen Konto sind neu. */
  s.assets.push({ id: 'gem', name: 'Gemeinschaft', kind: 'giro', vals: [{ d: '2026-12-01', v: 0, t: 1 }] }); const g = matchRows(s, rows, T, 'gem'); a.deepEqual(g.map(r => r.st), ['neu', 'neu']); g[0].cat = '>'; applyRows(s, { ...o, end: 700 }, g, 100, null, 'gem');
  a.deepEqual([s.moves[1].from, s.moves[1].to, s.tx[1].acc], ['gem', null, 'gem']); a.equal(assetValue(s, s.assets[1], T), 700); a.equal(s.settings.balance.amount, 94000); a.ok(!Object.values(s.rules).some(c => c[0] === '>'));
});
test('Auszug rückt das automatisch gebuchte Gehalt auf den echten Tag', () => {
  const s = C.freshState(); s.rec = [pay(1, { next: '2027-01-01' })]; s.tx = [tx('2026-12-01', 248000, { cat: 'gehalt', rid: 'g1', auto: true, note: 'Gehalt' })];
  const m = matchRows(s, [{ date: '2026-11-30', amount: 248000, note: 'Gehalt', raw: '' }], T); a.equal(m[0].st, 'da'); applyRows(s, { from: '2026-11-30', to: '2026-12-02', end: null, diff: null }, m); a.equal(s.tx[0].date, '2026-11-30'); a.equal(C.period('2026-12', C.startOf(s)).from, '2026-11-30');
});

test('Kündigungsschreiben und Fristen', () => {
  const r = { id: 'r1', name: 'Handy; Tarif, groß', amount: -1999, end: '2027-02-12', notice: 1, renew: 12 }, s = { rec: [r, { id: 'r2', name: 'Alt', amount: -5, end: '2026-01-01', notice: 0, renew: 0 }] }, l = deadlines(s, T); a.deepEqual(l.map(x => [x.r.id, x.by]), [['r1', '2027-01-12']]);
  const t = cancelText(r, { name: 'Erika Beispiel', addr: '', no: '42', end: '2027-02-12' }, T); a.match(t, /fristgerecht zum 12\. Februar 2027/); a.match(t, /Vertragsnummer: 42/); a.match(cancelText(r, {}, T), /Vertrag zum nächstmöglichen Zeitpunkt/);
  const i = icsOf([...l, { r: { id: 'x', name: 'Ä'.repeat(80) }, by: T, end: T }], new Date('2026-12-23T10:00:00Z')); a.match(i, /SUMMARY:Handy\\; Tarif\\, groß kündigen\r\n/); a.match(i, /DTSTART;VALUE=DATE:20270112\r\nDTEND;VALUE=DATE:20270113/); a.match(i, /DTSTAMP:20261223T100000Z/); a.ok(i.split('\r\n').every(z => Buffer.byteLength(z) <= 75)); a.ok(!/19,99|1999/.test(i));
});
test('Sicherung: alte ohne neue Felder geht, falsche Umbuchung nicht', () => {
  const old = JSON.parse(JSON.stringify(C.freshState())); delete old.moves; delete old.me; delete old.settings.payday; const n = C.checkBackup(old); a.deepEqual([n.moves, n.me, n.settings.payday], [[], null, null]);
  const s = base(); s.moves = [{ id: 'm1', date: T, amount: 5, from: null, to: 'bar1', note: '', c: 1 }]; s.tx = [tx(T, -5, { acc: 'bar1' })]; s.me = { name: 'E', addr: '' }; const r = C.checkBackup(JSON.parse(JSON.stringify(s))); a.deepEqual([r.moves, r.tx, r.me, r.assets], [s.moves, s.tx, s.me, s.assets]);
  for (const f of [{ amount: -5 }, { to: null }, { to: '<b>' }, { date: 'x' }]) a.throws(() => C.checkBackup({ ...s, moves: [{ ...s.moves[0], ...f }] })); a.throws(() => C.checkBackup({ ...s, tx: [tx(T, 1, { acc: '"><' })] }));
  a.ok(C.checkBackup(JSON.parse(JSON.stringify(C.demoState(T)))));
});
