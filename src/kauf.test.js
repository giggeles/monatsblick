const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'); require('./steuer.js'); require('./sonder.js'); require('./vermoegen.js'); require('./einblick.js'); const K = require('./kauf.js');
let n = 0; const tx = (date, amount, note, cat, x) => ({ id: 'k' + (++n), date, amount, note, cat, c: n, ...x }), st = o => Object.assign(C.freshState(), o);
const rec = (id, name, amount, cat, day, next, x) => ({ id, name, amount, cat, freq: 'm1', day, next, ...x });
const said = t => K.parseSaid(t, '2026-06-10').map(p => [p.note, p.amount, p.date]);

test('Heute: Tagesbetrag vom Morgen, danach der von morgen', () => {
  const s = st({ tx: [tx('2026-06-01', 60000, 'Gehalt', 'gehalt')] });
  a.deepEqual(K.dayLeft(s, '2026-06-11'), { spent: 0, ration: 3000, left: 3000, next: 3157, days: 20, free: 60000 });
  s.tx.push(tx('2026-06-11', -1000, 'Rewe', 'lebensmittel'), tx('2026-06-11', -2000, 'Strom', 'wohnen', { rid: 'r' }));
  const d = K.dayLeft(s, '2026-06-11'); a.deepEqual([d.spent, d.ration, d.left, d.next], [1000, 2900, 1900, 3000]);
  s.tx.push(tx('2026-06-11', -5000, 'Schuhe', 'shopping')); a.equal(K.dayLeft(s, '2026-06-11').left, 2900 - 6000);
  a.equal(K.dayLeft(s, '2026-06-30').next, null); a.equal(K.dayLeft(st({}), '2026-06-11').ration, 0);
});
test('Vor dem Kauf: jetzt, nächster Monat, Konto', () => {
  const s = st({ rec: [rec('g', 'Gehalt', 200000, 'gehalt', 1, '2026-07-01'), rec('m', 'Miete', -80000, 'wohnen', 1, '2026-07-01')], tx: [tx('2026-06-01', 200000, 'Gehalt', 'gehalt'), tx('2026-06-01', -80000, 'Miete', 'wohnen', { rid: 'm' }), tx('2026-06-05', -60000, 'Rewe', 'lebensmittel')] });
  s.settings.balance = { amount: 90000, date: '2026-06-10', ts: 1e15 };
  const x = K.buyCheck(s, 40000, '2026-06-11'); a.deepEqual([x.now.free, x.now.per, x.now.was, x.fit, x.now.low.b, x.next.pot, x.next.free, x.next.from], [20000, 1052, 3157, 'knapp', 50000, 120000, 80000, '2026-07-01']);
  a.equal(K.buyCheck(s, 70000, '2026-06-11').fit, 'nein'); a.equal(K.buyCheck(s, 6000, '2026-06-11').fit, 'ja'); a.equal(K.buyCheck(st({}), 100, '2026-06-11').next, null);
  a.equal(K.buyRate(100000, 3), 33400); a.equal(K.buyRate(99, 2), 100);
});
test('Schreibweise wie beim letzten Mal', () => {
  const s = st({ tx: [tx('2026-06-01', -500, 'REWE', 'lebensmittel'), tx('2026-06-02', -500, 'H&M', 'shopping')] });
  a.deepEqual(['Rewe', 'h&m', 'Dm', 'Bäcker', ''].map(n => K.spell(s, n)), ['REWE', 'H&M', 'dm', 'Bäcker', '']); a.deepEqual([K.perNext(30000, 1), K.perNext(30000, 4), K.perNext(-5, 4), K.perNext(5, 0)], [30000, 10000, 0, 0]);
});
test('Vom Monat übrig: nur volle Monate mit Einkommen und Ausgaben', () => {
  const s = st({ tx: [tx('2026-04-01', 100000, 'Gehalt', 'gehalt'), tx('2026-04-03', -40000, 'a', 'essen'), tx('2026-05-01', 100000, 'Gehalt', 'gehalt'), tx('2026-05-03', -80000, 'a', 'essen'), tx('2026-03-03', -5000, 'a', 'essen')] });
  a.equal(K.monthRest(s, '2026-06-10'), 40000); a.equal(K.monthRest(st({}), '2026-06-10'), null);
});
test('Gewohnheiten: fester Preis, schwankender Preis, passender Betrag', () => {
  const s = st({ tx: [tx('2026-06-01', -420, 'Bäcker', 'lebensmittel'), tx('2026-06-05', -420, 'Bäcker', 'lebensmittel'), tx('2026-06-02', -5310, 'Rewe', 'lebensmittel'), tx('2026-06-06', -2145, 'Rewe', 'lebensmittel'), tx('2026-06-06', -1800, 'Kino', 'freizeit'), tx('2026-06-03', -300, 'Miete', 'wohnen', { rid: 'x' })] });
  const h = K.habits(s, '2026-06-10'); a.deepEqual(h.map(x => [x.name, x.amount]).sort(), [['Bäcker', 420], ['Rewe', null]]);
  a.equal(K.habits(s, '2026-06-10', 6, 2145)[0].name, 'Rewe'); s.tx.push(tx('2026-06-10', -420, 'Bäcker', 'lebensmittel')); a.deepEqual(K.habits(s, '2026-06-10').map(x => x.name), ['Rewe']); a.equal(K.habits(s, '2026-10-10').length, 0);
});
test('Zahlwörter', () => {
  for (const [w, v] of [['zwölf', 12], ['fünfundzwanzig', 25], ['einundneunzig', 91], ['hundert', 100], ['zweihundertfünfzig', 250], ['dreihundertfünfunddreißig', 335], ['hundertzwanzig', 120], ['Bäcker', null], ['Hund', null], ['und', null]]) a.equal(K.wordNum(w), v, w);
  for (const [t, v] of [['zwölf Euro fünfzig bei Rewe', '12,50 € bei Rewe'], ['12 Euro 50 Rewe', '12,50 € Rewe'], ['5 Euro und 20 Cent', '5,20 €'], ['50 Cent Automat', '0,50 € Automat'], ['4 € Bäcker', '4 € Bäcker'], ['12,50 € Rewe', '12,50 € Rewe'], ['5 Euro und vier Euro', '5 € und 4 €']]) a.equal(K.wordsToDigits(t), v);
});
test('Ein Satz: eine Zahlung', () => {
  a.deepEqual(said('12,50 Rewe gestern'), [['Rewe', 1250, '2026-06-09']]); a.deepEqual(said('Ich habe zwölf Euro fünfzig bei Rewe bezahlt'), [['Rewe', 1250, null]]);
  a.deepEqual(said('8,50 Obst und Gemüse'), [['Obst und Gemüse', 850, null]]); a.deepEqual(said('Obst und Gemüse 8,50'), [['Obst und Gemüse', 850, null]]);
  a.deepEqual(said('Das Futterhaus 20'), [['Das Futterhaus', 2000, null]]); a.deepEqual(said('Rewe'), []); a.deepEqual(said(''), []); a.deepEqual(said('1.234,56 € MediaMarkt'), [['MediaMarkt', 123456, null]]); a.deepEqual(said('9,99 H&M'), [['H&M', 999, null]]);
});
test('Ein Satz: mehrere Zahlungen', () => {
  a.deepEqual(said('Zwölf Euro fünfzig bei Rewe und vier Euro beim Bäcker'), [['Rewe', 1250, null], ['Bäcker', 400, null]]);
  a.deepEqual(said('12,50 € Rewe, 4,20 € Bäcker und 30 € Tanken gestern'), [['Rewe', 1250, '2026-06-09'], ['Bäcker', 420, '2026-06-09'], ['Tanken', 3000, '2026-06-09']]);
  a.deepEqual(said('Gestern 12,50 € Rewe und heute 4,20 € Bäcker'), [['Rewe', 1250, '2026-06-09'], ['Bäcker', 420, '2026-06-10']]);
  a.deepEqual(said('Rewe 12,50 und Obst und Gemüse 8,30'), [['Rewe', 1250, null], ['Obst und Gemüse', 830, null]]);
  a.deepEqual(said('7 Kaffee und 12 Kino'), [['Kaffee', 700, null], ['Kino', 1200, null]]); a.deepEqual(said('2 Kaffee und 3 Kuchen 12,50'), [['2 Kaffee und 3 Kuchen', 1250, null]]);
  a.deepEqual(said('5 Euro Kaffee. 20 Euro Friseur.'), [['Kaffee', 500, null], ['Friseur', 2000, null]]);
});
