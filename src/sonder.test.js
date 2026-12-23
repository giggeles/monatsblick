const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'), X = require('./steuer.js'), B = require('./sonder.js'); require('./vermoegen.js'); require('./einblick.js'); require('./lohn.js');
let n = 0; const tx = (date, amount, note, x) => ({ id: 'b' + (++n), date, amount, note, cat: amount > 0 ? 'einnahme' : 'mobil', c: n, ...x });
const st = (o, t) => { const s = Object.assign(C.freshState(), o); Object.assign(s.tax, t); return s; };
const ticket = m => tx(m + '-01', -6300, 'Deutschlandticket');

test('Sonderzahlungen erkennen', () => {
  for (const [t, k] of [['Weihnachtsgeld', 'weihnacht'], ['Bonus Q3', 'praemie'], ['Prämie', 'praemie'], ['Urlaubsgeld 2026', 'urlaub'], ['Fahrtkostenzuschuss Oktober', 'fahrt'], ['Erstattung Deutschlandticket', 'ticket'], ['Deutschlandticket zurück', 'ticket'], ['13. Gehalt', 'weihnacht'], ['Auslagen erstattet', 'auslage']]) a.equal(B.bonusIncome(t), k, t);
  for (const t of ['Deutschlandticket', 'Versicherungsprämie', 'Gehalt', 'Kinoticket', 'Edeka', 'Geschenk Oma', 'Weihnachtsmarkt', 'Reisekosten Rom', 'Ticket Konzert']) a.equal(B.bonusIncome(t), null, t);
});
test('Offene Erstattungen: sechs Monate Ticket, älteste zuerst, Teilbetrag', () => {
  const l = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'].map(ticket), s = st({ tx: [...l, ticket('2027-01')], backs: { deutschlandticket: true } });
  let [c] = B.claims(s, '2026-06-20'); a.deepEqual([c.k, c.sum, c.items.length, c.from, c.to, c.expect], ['ticket', 37800, 6, '2026-01', '2026-06', 37800]);
  a.deepEqual(B.claimFit(c, 18900).map(t => t.id), l.slice(0, 3).map(t => t.id)); a.equal(B.claimFit(c, 20000).length, 6);
  a.equal(B.claimIn(c, '2026-02', '2026-04').length, 3);
  s.tx.push(tx('2026-06-20', 15120, 'Ticket', { bonus: { k: 'ticket', tax: 'weg', refs: l.slice(0, 3).map(t => t.id) } }));
  [c] = B.claims(s, '2026-06-20'); a.deepEqual([c.items.length, c.sum, c.expect], [3, 18900, 15120]);
  l[5].back = false; a.equal(B.claims(s, '2026-06-20')[0].items.length, 2);
  a.equal(B.claims(st({ tx: l }), '2026-06-20').length, 0); a.equal(B.claims(st({ tx: [tx('2026-06-01', -5000, 'Hotel', { back: true })] }), '2026-06-20')[0].k, 'auslage');
});
test('Wann die Erstattung kommt und was noch zu klären ist', () => {
  const l = ['2026-01', '2026-02', '2026-03', '2026-04'].map(ticket), s = st({ tx: [...l, tx('2026-04-10', 12600, 'Ticket', { bonus: { k: 'ticket', tax: 'weg', refs: [l[0].id, l[1].id] } })], backs: { deutschlandticket: true } });
  a.deepEqual((({ next, late }) => [next, late])(B.claims(s, '2026-05-02')[0]), ['2026-06', false]); a.equal(B.claims(s, '2026-07-02')[0].late, true);
  const f = st({ tx: l }); a.deepEqual(B.backAsk(f), [{ key: 'deutschlandticket', name: 'Deutschlandticket' }]); a.equal(B.claimPool(f, 'ticket', '2026-05-02').items.length, 4); a.equal(B.backAsk(s).length, 0);
  a.equal(B.claims(st({ tx: l, backs: { deutschlandticket: true } }), '2026-09-02')[0].late, true);
});
test('Erstattete Auslagen sind nicht absetzbar', () => {
  const b = tx('2026-03-01', -9000, 'Fachbuch', { tax: { k: 'arbeitsmittel' } }), v = x => X.taxYear(st({ tx: [x] }), 2026).sum.arbeitsmittel || 0;
  a.equal(v(b), 9000); a.equal(v({ ...b, back: true }), 0);
});
test('Erwartung: jährlich bei Weihnachtsgeld, sonst aus dem Abstand', () => {
  const b = (d, amt, k) => tx(d, amt, B.BONUS[k].name, { bonus: { k, tax: B.BONUS[k].tax } });
  a.deepEqual(B.bonusNext(st({ tx: [b('2025-11-27', 90000, 'weihnacht')] }), '2026-10-01').map(x => [x.ym, x.amount]), [['2026-11', 90000]]);
  a.equal(B.bonusNext(st({ tx: [b('2026-03-10', 50000, 'praemie')] }), '2026-10-01').length, 0);
  a.equal(B.bonusNext(st({ tx: [b('2026-03-10', 9000, 'fahrt'), b('2026-06-11', 9900, 'fahrt')] }), '2026-08-01')[0].ym, '2026-09');
  a.equal(B.bonusNext(st({ tx: [b('2026-03-10', 9000, 'fahrt'), b('2026-06-11', 9900, 'fahrt')] }), '2026-12-01').length, 0);
});
test('Steuer auf eine Einmalzahlung ist die Differenz zweier Jahre', () => {
  const p = X.taxParams(2026), c = B.bonusCut(3600000, 300000, p, false, 'BW');
  a.ok(c.lst > 60000 && c.lst < 90000, 'Lohnsteuer ' + c.lst); a.ok(c.sv > 60000 && c.sv < 68000, 'Sozialabgaben ' + c.sv); a.equal(c.net, 300000 - c.lst - c.soli - c.kist - c.sv);
  a.equal(B.bonusCut(1200000, 50000, p, false).lst, 0);
  const s = st({}, { years: { 2026: { pay: { month: true, n: 12, gross: 300000, lst: 28000 } } } }), g = B.bonusGross(s, 2026, c.net); a.ok(Math.abs(g - 300000) <= 100, 'Brutto ' + g);
  a.equal(B.bonusGross(st({}), 2026, 100000), null);
});
test('Lohn: Sonderzahlung zählt mit Steuer, Jahresbescheinigung bleibt unangetastet', () => {
  const pay = { month: true, n: 12, gross: 300000, lst: 28000 }, x = tx('2026-11-27', 180000, 'Weihnachtsgeld', { bonus: { k: 'weihnacht', tax: 'lohn', gross: 300000 } }), t = (l, y) => X.taxYear(st({ tx: l }, { years: { 2026: { pay: y } } }), 2026);
  const r0 = t([], pay), r1 = t([x], pay); a.equal(r1.pay.gross - r0.pay.gross, 300000); a.ok(r1.pay.lst > r0.pay.lst + 50000); a.ok(Math.abs(r1.refund - r0.refund) < 15000, `${r0.refund} ${r1.refund}`);
  const y = { month: false, gross: 3900000, lst: 420000 }; a.equal(t([x], y).pay.gross, 3900000);
  a.equal(t([x], { ...pay, extra: 100000 }).pay.gross - r0.pay.gross, 100000);
});
test('Ticket-Erstattung mindert den Arbeitsweg, auch ohne Lohnangaben', () => {
  const way = { km: 24, car: true, days: [1, 2, 3, 4, 5], ho: 0, off: 30, land: 'BW', from: '', until: '' }, r = (tax, pay) => X.taxYear(st({ tx: [tx('2026-07-01', 37800, 'Ticket', { bonus: { k: 'ticket', tax } })] }, { way, years: pay ? { 2026: { pay } } : {} }), 2026).way;
  const f = r('frei'); a.equal(f.val - r('weg').val, 37800); a.equal(f.back, 0);
  a.equal(r('weg', { month: true, n: 12, gross: 300000 }).back, 37800); a.equal(r('weg', { month: false, gross: 3600000, way: 10000 }).back, 10000);
});
test('Sicherung: gültige Zusätze bleiben, ungültige werden abgelehnt', () => {
  const s = C.demoState('2026-12-23'); s.settings.demo = false; const f = x => C.checkBackup(JSON.parse(JSON.stringify(x)));
  const r = f(s); a.equal(r.backs.deutschlandticket, true); a.ok(r.tx.some(t => t.bonus?.k === 'weihnacht')); a.ok(B.claims(s, '2026-12-23').length);
  for (const bad of [{ k: '<b>', tax: 'lohn' }, { k: 'ticket', tax: 'x' }, { k: 'ticket', tax: 'weg', from: '<img>' }, { k: 'ticket', tax: 'weg', refs: ['"><script>'] }, { k: 'praemie', tax: 'lohn', gross: -1 }, { k: 'constructor', tax: 'lohn' }]) a.throws(() => f({ ...s, tx: [tx('2026-01-01', 100, 'x', { bonus: bad })] }), JSON.stringify(bad));
  a.throws(() => f({ ...s, tx: [tx('2026-01-01', -100, 'x', { bonus: { k: 'ticket', tax: 'weg' } })] }));
});
