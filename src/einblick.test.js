const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'); require('./steuer.js'); require('./sonder.js'); require('./vermoegen.js'); const E = require('./einblick.js'); require('./lohn.js');
let n = 0; const tx = (date, amount, note, cat, x) => ({ id: 'e' + (++n), date, amount, note, cat, c: n, ...x });
const st = o => Object.assign(C.freshState(), o);
const rec = (id, name, amount, cat, day, next, x) => ({ id, name, amount, cat, freq: 'm1', day, next, ...x });

test('Tempo: Zeit gegen Geld', () => {
  const s = st({ tx: [tx('2026-06-01', 200000, 'Gehalt', 'gehalt'), tx('2026-06-02', -80000, 'Miete', 'wohnen', { rid: 'm' }), tx('2026-06-05', -30000, 'Rewe', 'lebensmittel')] }), p = E.paceOf(s, '2026-06', '2026-06-15');
  a.deepEqual([p.len, p.gone, p.pot, p.time, p.used, p.ahead], [30, 15, 120000, .5, .25, 30000]);
  a.equal(E.paceOf(st({ tx: [tx('2026-06-05', -100, 'x', 'sonst')] }), '2026-06', '2026-06-15').used, 1); a.equal(E.paceOf(st({}), '2026-06', '2026-06-15').used, 0);
});
test('Tage: gebucht und noch offen, heute fällige Zahlungen nicht doppelt', () => {
  const s = st({ rec: [rec('r1', 'Miete', -80000, 'wohnen', 20, '2026-06-20')], tx: [tx('2026-06-03', -500, 'Bäcker', 'essen'), tx('2026-06-03', 1000, 'Oma', 'einnahme')] }), d = E.daysOf(s, '2026-06', '2026-06-10');
  a.equal(d.length, 30); a.deepEqual([d[2].spent, d[2].in, d[19].open.length], [500, 1000, 1]);
});
test('Verlauf: Schnitt der Vormonate am selben Tag', () => {
  const s = st({ tx: [tx('2026-04-02', -1000, 'a', 'essen'), tx('2026-05-02', -3000, 'a', 'essen'), tx('2026-05-20', -5000, 'a', 'essen'), tx('2026-06-03', -500, 'a', 'essen')] }), c = E.monthCurve(s, '2026-06', '2026-06-10');
  a.deepEqual([c.now, c.months, c.own.at(-1), c.usual[9], c.usual[29], c.diff], [10, 2, 500, 2000, 4500, -1500]); a.equal(E.monthCurve(st({}), '2026-06', '2026-06-10').diff, null);
});
test('Geldfluss geht auf', () => {
  const s = C.demoState('2026-12-23'), f = E.flow(s, '2026-11-01', '2026-11-30'); a.ok(f.inc.some(x => x[0] === 'Weihnachtsgeld'));
  a.equal(f.total, f.fix.concat(f.free).reduce((x, y) => x + y[1], 0) + f.save + f.left);
});
test('Kurz-Check: Lücken, höchstens 14 Tage, automatische Buchungen zählen nicht', () => {
  const s = st({ check: { done: '2026-06-05', since: '2026-06-01' }, tx: [tx('2026-06-07', -500, 'a', 'essen'), tx('2026-06-08', -500, 'Miete', 'wohnen', { auto: true, rid: 'm' })] });
  a.deepEqual(E.openDays(s, '2026-06-10'), ['2026-06-06', '2026-06-08', '2026-06-09']); a.deepEqual(E.openDays(s, '2026-06-06'), []); a.equal(E.openDays(s, '2026-09-01').length, 14); a.deepEqual(E.openDays(st({}), '2026-06-10'), []);
});
test('Wie immer: häufig, mittlerer Betrag, nicht wenn heute schon da', () => {
  const l = [1, 2, 3, 4, 5].map(i => tx(`2026-06-0${i}`, -(300 + i * 10), 'Bäcker', 'essen')), s = st({ tx: [...l, tx('2026-06-02', -900, 'Kino', 'freizeit')] });
  a.deepEqual(E.usual(s, '2026-06-08').map(x => [x.name, x.amount, x.cat]), [['Bäcker', 330, 'essen']]); s.tx.push(tx('2026-06-08', -300, 'Bäcker', 'essen')); a.equal(E.usual(s, '2026-06-08').length, 0);
});
test('Budget mit Übertrag und Umschichten', () => {
  const s = st({ budgets: { essen: 10000 }, tx: [tx('2026-04-02', -7000, 'a', 'essen'), tx('2026-05-02', -12000, 'a', 'essen'), tx('2026-06-02', -4000, 'a', 'essen')] }), b = () => E.budgetsOf(s, '2026-06', '2026-06-15')[0];
  a.deepEqual([b().total, b().left, b().time], [10000, 6000, .5]); s.settings.roll = '2026-04'; a.deepEqual([b().carry, b().total], [1000, 11000]); s.shift = { '2026-06': { essen: 2000 } }; a.equal(b().left, 9000);
  s.settings.roll = '2026-05'; a.equal(b().carry, -2000); s.settings.roll = '2026-01'; a.equal(b().carry, 1000);
});
test('Preisänderung eines Vertrags, auch wenn sie erst kommt', () => {
  const l = [1, 2, 3].map(i => tx(`2026-0${i}-05`, -1299, 'Netflix', 'abos', { rid: 'n' })), s = st({ rec: [rec('n', 'Netflix', -1399, 'abos', 5, '2026-04-05')], tx: l }), [p] = E.priceChanges(s, '2026-03-20');
  a.deepEqual([p.from, p.to, p.d, p.year], [1299, 1399, '2026-04-05', 1200]); a.equal(E.priceChanges(s, '2027-06-20').length, 0);
});
test('Sammlung: Summe mit Erstattung, je Tag, Zuordnung nach Zeitraum', () => {
  const s = st({ sets: [{ id: 'p1', name: 'Portugal', from: '2026-06-01', to: '2026-06-10' }], tx: [tx('2026-06-02', -30000, 'Hotel', 'reisen', { set: 'p1' }), tx('2026-06-03', -5000, 'Essen', 'essen', { set: 'p1' }), tx('2026-06-20', 5000, 'Anteil Ben', 'einnahme', { set: 'p1' })] }), i = E.setInfo(s, 'p1');
  a.deepEqual([i.sum, i.days, i.perDay, i.cats[0][0]], [30000, 10, 3000, 'reisen']); a.equal(E.setFor(s, '2026-06-10').id, 'p1'); a.equal(E.setFor(s, '2026-06-11'), undefined);
});
test('Berichte: Monat fällig, bis er angesehen ist, Jahr stimmt mit Geldfluss', () => {
  const s = C.demoState('2026-12-23'); a.equal(E.dueReport(s, '2026-12-23'), '2026-11'); s.closed['2026-11'] = 1; a.equal(E.dueReport(s, '2026-12-23'), null);
  const r = E.report(s, '2026-11', '2026-12-23'); a.equal(r.left, r.s.income - r.out - r.s.saved); a.ok(r.months > 0 && r.shops.length > 3 && r.free >= 0);
  const y = E.yearReport(s, 2026, '2026-12-23'); a.equal(y.months.reduce((x, m) => x + m.in, 0), y.f.total); a.equal(y.months.reduce((x, m) => x + m.out, 0), y.f.out);
});
test('Zukunft: ohne Rendite nur Einzahlungen, mit Rendite Zinseszins', () => {
  const s = st({ settings: { ...C.freshState().settings, balance: { amount: 100000, date: '2026-06-01', ts: 1 } }, rec: [rec('e', 'ETF', -10000, 'sparen', 1, '2026-07-01')], assets: [{ id: 'd', name: 'ETF', kind: 'depot', feed: 'e', vals: [{ d: '2026-06-01', v: 1000000 }] }] });
  const f0 = E.future(s, '2026-06-01', { years: 1 }); a.deepEqual([f0.start, f0.end, f0.rate], [1100000, 1220000, 10000]); const f = E.future(s, '2026-06-01', { years: 1, ret: 5, extra: 5000 });
  a.equal(f.rate, 15000); a.ok(Math.abs(f.gain - 54100) < 700, 'Zuwachs ' + f.gain); a.equal(f.end, f.pts.at(-1).paid + f.gain);
});
test('Zukunft: Kredit sinkt höchstens auf null', () => {
  const s = st({ rec: [rec('k', 'Kredit', -10000, 'sonst', 1, '2026-07-01')], assets: [{ id: 'd', name: 'Kredit', kind: 'schuld', feed: 'k', vals: [{ d: '2026-06-01', v: 50000 }] }] }), f = E.future(s, '2026-06-01', { years: 1 }); a.deepEqual([f.start, f.end], [-50000, 0]);
});
test('Notgroschen in Monaten', () => {
  const s = C.demoState('2026-12-23'), r = E.runway(s, '2026-12-23'); a.ok(r.n > 3 && r.n < 9, String(r.n)); a.equal(E.runway(st({}), '2026-06-01'), null);
});
test('Sicherung: neue Teile bleiben, Unsinn fällt weg', () => {
  const s = C.demoState('2026-12-23'), f = o => C.checkBackup(JSON.parse(JSON.stringify({ ...s, ...o })));
  const r = f({ check: { done: '2026-12-22', since: '2026-12-01' }, sets: [{ id: 'a1', name: 'Reise' }, { id: '"><b', name: 'x' }], shift: { '2026-12': { essen: 500, böse: 1 }, '<b>': {} }, closed: { '2026-11': 1, '2026': 1, '<i>': 1 } });
  a.deepEqual([r.check.done, r.sets.length, r.shift, r.closed], ['2026-12-22', 1, { '2026-12': { essen: 500 } }, { '2026-11': 1, 2026: 1 }]);
  const old = f({}); for (const k of ['check', 'sets', 'shift', 'closed']) delete old[k]; const o = C.checkBackup(old); a.deepEqual([o.check, o.sets, o.shift, o.closed], [null, [], {}, {}]);
  a.throws(() => f({ tx: [tx('2026-01-01', -100, 'x', 'sonst', { set: '"><img>' })] })); const look = o => f({ settings: { ...s.settings, ton: undefined, ...o } }).settings; a.deepEqual([look({ ton: '<b>', roll: 'x' }).ton, look({ farbe: 'tinte' }).ton, look({ farbe: 'kiefer' }).ton, look({ ton: 'tinte' }).ton, look({ serie: '<b>' }).serie, look({ serie: 7 }).serie], ['oliv', 'oliv', 'kiefer', 'tinte', 0, 7]); a.equal('farbe' in JSON.parse(JSON.stringify(look({ farbe: '<b>' }))), false);
});
test('Strichliste: Tage in Folge unter dem Tagesbetrag', () => {
  /* 3.000 € auf 30 Tage sind 100 € am Tag. Der 5. war zu teuer, danach lief es. */
  const pay = tx('2026-06-01', 300000, 'Gehalt', 'gehalt'), day = (d, v) => tx(`2026-06-${d}`, -v, 'Rewe', 'lebensmittel'), s = o => st({ check: { done: '2026-05-31', since: '2026-05-31' }, ...o });
  const l = [pay, day('02', 1000), day('03', 9000), day('04', 5000), day('05', 40000), day('06', 2000), day('07', 9900), day('08', 100)];
  a.equal(E.serie(s({ tx: l }), '2026-06-09').n, 3); a.equal(E.serie(s({ tx: l.slice(0, 4) }), '2026-06-05').n, 4);
  /* Ein Tag ohne Eintrag zählt erst, wenn der Kurz-Check ihn bestätigt hat. */
  const gap = l.filter(t => t.date !== '2026-06-07'); a.equal(E.serie(s({ tx: gap }), '2026-06-09').n, 1); a.equal(E.serie(s({ tx: gap, check: { done: '2026-06-08', since: '2026-05-31' } }), '2026-06-09').n, 3);
  /* Heute zählt noch nicht mit, die App sagt nur, ob es gut aussieht. */
  a.deepEqual([E.serie(s({ tx: [...l, day('09', 100)] }), '2026-06-09').heute, E.serie(s({ tx: [...l, day('09', 90000)] }), '2026-06-09').heute], [true, false]);
  a.equal(E.serie(st({}), '2026-06-09').n, 0); a.equal(E.serie(s({ tx: [day('08', 100)] }), '2026-06-09').n, 0);
});
test('Mehrere Zeilen: Uhrzeit, Doppelte, fehlender Betrag, Einnahme', () => {
  const s = st({ tx: [tx('2026-12-22', -1250, 'Rewe', 'lebensmittel')] }), l = E.parseLines('12,50 Rewe gestern\n4,20 € Bäcker 21.12.26, 14:05\n\nohne Betrag\n+50 Oma\n7 Kaffee\n7 Kaffee\n1.234,56 € MediaMarkt 20.12.2026 um 9:30 Uhr', '2026-12-23', s);
  a.deepEqual(l.map(x => [x.date, x.amount, x.note, x.dup]), [['2026-12-22', -1250, 'Rewe', true], ['2026-12-21', -420, 'Bäcker', false], ['2026-12-23', null, 'ohne Betrag', false], ['2026-12-23', 5000, 'Oma', false], ['2026-12-23', -700, 'Kaffee', false], ['2026-12-23', -700, 'Kaffee', true], ['2026-12-20', -123456, 'MediaMarkt', false]]);
  a.deepEqual([l[1].cat, l[3].cat], ['lebensmittel', 'einnahme']);
});

test('Auf ganze Euro gerundete Posten ergeben genau die gerundete Summe', () => {
  for (const l of [[149, 149, 149], [12345, -6789, 333, 950], [50, 50, 50, 50], [-3849, 10049, 1050], [100000]]) {
    const r = ganz(l), s = l.reduce((x, y) => x + y, 0); a.ok(r.every((v, i) => v % 100 === 0 && Math.abs(v - l[i]) <= 100), String(r)); a.equal(r.reduce((x, y) => x + y, 0), Math.round(s / 100) * 100);
  }
  a.deepEqual(ganz([]), []);
});
