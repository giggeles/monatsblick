const test = require('node:test'), a = require('node:assert/strict'), { CALC, grow, realOf, effective } = require('./rechner.js');
const near = (x, y, d = 2) => a.ok(Math.abs(x - y) <= d, `${x} statt ${y}`);

test('Sparplan: ohne Zins die Summe, mit Zins wie die Formel, Kosten und Kaufkraft', () => {
  a.deepEqual([grow(100000, 10000, 2, 0).end, grow(100000, 10000, 2, 0).put], [340000, 340000]);
  near(CALC.sparplan({ start: 1000000, rate: 0, years: 10, pct: 7 }).end, 1967151); near(CALC.sparplan({ start: 1000000, rate: 0, years: 10, pct: 7, ter: 1 }).end, 1790848); a.equal(realOf(121899, 10, 2), 100000);
  const r = CALC.sparplan({ start: 0, rate: 10000, years: 30, pct: 6 }), i = 1.06 ** (1 / 12) - 1; near(r.end, 10000 * ((1 + i) ** 360 - 1) / i); a.equal(r.pts.length, 31);
});
test('Sparrate trifft das Ziel, ist das Geld schon da, ist sie null', () => {
  const r = CALC.sparrate({ target: 1000000, start: 100000, years: 5, pct: 4 }); a.ok(r.end >= 1000000 && r.end < 1000100, String(r.end)); a.equal(CALC.sparrate({ target: 100000, start: 100000, years: 5, pct: 2 }).rate, 0); a.equal(CALC.sparrate({ target: 120000, start: 0, years: 1, pct: 0 }).rate, 10000);
});
test('Notgroschen', () => {
  a.deepEqual(CALC.notgroschen({ spend: 150000, months: 3, have: 300000, rate: 20000 }), { goal: 450000, miss: 150000, n: 2, months: 8 }); a.equal(CALC.notgroschen({ spend: 150000, months: 3, have: 500000, rate: 0 }).months, 0); a.equal(CALC.notgroschen({ spend: 150000, months: 3, have: 0, rate: 0 }).months, null);
});
test('Einmal oder in Raten: steigt der Kurs, liegt einmal vorn, fällt er, liegen Raten vorn', () => {
  const r = CALC.einmal({ sum: 1200000, months: 12, pct: 6, wait: 0 }); near(r.all, 1272000); a.ok(r.all > r.rates && r.rates > 1200000 && r.downRates > r.down);
  const z = CALC.einmal({ sum: 1200000, months: 12, pct: 0, wait: 0 }); near(z.rates, 1200000); a.equal(z.all, 1200000);
});
test('Zwei Fonds: der günstigere liegt vorn', () => { const r = CALC.fonds({ start: 0, rate: 20000, years: 30, pct: 6, terA: .2, terB: 1.5 }); a.ok(r.a.end > r.b.end); a.equal(r.diff, r.a.end - r.b.end); a.equal(r.put, 7200000); });
test('Tages- und Festgeld nach Steuern', () => {
  const r = CALC.zins({ sum: 1000000, months: 12, tag: 2, fest: 3, free: 100000 }); a.deepEqual([r.tag, r.fest, r.tagNet, r.festNet, r.diff], [20000, 30000, 20000, 30000, 10000]);
  a.equal(CALC.zins({ sum: 1000000, months: 12, tag: 2, fest: 3, free: 0 }).festNet, 30000 - Math.round(30000 * .26375));
});
test('Entnahme: Rate braucht das Geld genau auf, vom Zins allein reicht es ewig', () => {
  a.equal(CALC.entnahme({ have: 1200000, pct: 0, years: 10, want: 0 }).rate, 10000); const r = CALC.entnahme({ have: 10000000, pct: 5, years: 20, want: 0 }), i = 1.05 ** (1 / 12) - 1; let v = 10000000; for (let m = 0; m < 240; m++) v = v * (1 + i) - r.rate; near(v, 0, 500);
  a.equal(CALC.entnahme({ have: 10000000, pct: 5, years: 20, want: 30000 }).lasts, Infinity); a.equal(CALC.entnahme({ have: 1200000, pct: 0, years: 10, want: 20000 }).lasts, 60);
});
test('VL: Zulage nur bis 40.000 Euro zu versteuerndem Einkommen, gerechnet wird auf ganze Euro', () => {
  const o = { kind: 'fonds', boss: 2000, own: 2000, zve: 3000000, pct: 0 }; a.equal(CALC.vl(o).plus, 8000); a.equal(CALC.vl({ ...o, zve: 4100000 }).plus, 0); a.equal(CALC.vl({ ...o, kind: 'bau' }).plus, 4300); a.equal(CALC.vl({ ...o, boss: 665, own: 0 }).plus, 1600); a.equal(CALC.vl(o).best, 3334);
});
test('Altersvorsorgedepot: Zulagen laut Gesetz ab 2027', () => {
  const o = { rate: 15000, kids: 0, young: false, years: 1, pct: 0, tax: 0 }, r = CALC.avd(o); a.deepEqual([r.year, r.plus, r.end], [180000, 54000, 234000]); a.equal(CALC.avd({ ...o, rate: 3000 }).plus, 18000); a.equal(CALC.avd({ ...o, rate: 900 }).ok, false); a.equal(CALC.avd({ ...o, rate: 900 }).plus, 0);
  a.equal(CALC.avd({ ...o, rate: 2500, kids: 2 }).kids, 60000); a.equal(CALC.avd({ ...o, young: true }).end, 254000); a.equal(CALC.avd({ ...o, tax: 42 }).tax, Math.round(234000 * .42) - 54000); a.equal(CALC.avd({ ...o, rate: 60000 }).over, 36000);
});
test('Verkauf: Teilfreistellung, Pauschbetrag, Kirchensteuer, Verlust', () => {
  a.deepEqual(CALC.verkauf({ value: 2000000, cost: 1000000, art: 'etf', free: 100000 }), { gain: 1000000, taxable: 700000, used: 100000, tax: 158250, net: 1841750 }); a.equal(CALC.verkauf({ value: 900, cost: 1000, art: 'aktie', free: 0 }).tax, 0);
  a.equal(CALC.verkauf({ value: 1100000, cost: 1000000, art: 'aktie', free: 0, kist: .09 }).tax, 27995);
});
test('Aufteilung: neues Geld fließt dorthin, wo am meisten fehlt, die Summe stimmt', () => {
  const r = CALC.teilen({ add: 100000, list: [{ k: 'a', v: 600000, want: 70 }, { k: 'b', v: 300000, want: 30 }] }); a.deepEqual(r.list.map(x => x.add), [100000, 0]); a.equal(r.all, 1000000); a.equal(r.list[0].then, 70);
  const q = CALC.teilen({ add: 10001, list: [{ k: 'a', v: 0, want: 33 }, { k: 'b', v: 0, want: 33 }, { k: 'c', v: 0, want: 34 }] }); a.equal(q.list.reduce((s, x) => s + x.add, 0), 10001);
});
test('Kredit und Ratenkauf', () => {
  const r = CALC.kredit({ sum: 1000000, pct: 6, months: 48, rate: 0 }); near(r.rate, 23412.4, 1); a.equal(r.months, 48); a.ok(r.cost > 120000 && r.cost < 126000, String(r.cost));
  a.equal(CALC.kredit({ sum: 1000000, pct: 12, months: 12, rate: 5000 }).months, null); a.equal(CALC.kredit({ sum: 120000, pct: 0, months: 12, rate: 0 }).rate, 10000);
  near(effective(1000000, r.rate, 48), 6, .02); a.equal(effective(120000, 10000, 12), 0);
});
