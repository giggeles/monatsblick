/* Rechner rund ums Sparen, Anlegen und Leihen. Ohne Oberfläche. Beträge in Cent, Zinsen in Prozent im Jahr.
   Jede Funktion rechnet mit den Zahlen, die der Nutzer eingibt. Eine Empfehlung ist nichts davon. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'), require('./depot.js'));
const monthly = pct => (1 + pct / 100) ** (1 / 12) - 1;
/* Monat für Monat, Rate am Monatsende. Liefert auch die Punkte für das Bild, einen je Jahr. */
function grow(start, rate, years, pct) {
  const i = monthly(pct), pts = [{ y: 0, v: start, in: start }]; let v = start, put = start;
  for (let m = 1; m <= Math.round(years * 12); m++) { v = v * (1 + i) + rate; put += rate; if (m % 12 === 0) pts.push({ y: m / 12, v: Math.round(v), in: Math.round(put) }); }
  return { end: Math.round(v), put: Math.round(put), gain: Math.round(v - put), pts };
}
/* Kaufkraft: was der Endbetrag nach heutigem Geld wert ist. */
const realOf = (v, years, infl) => Math.round(v / (1 + infl / 100) ** years);
const CALC = {
  /* 1: Was wird aus einem Sparplan? Die Kosten des Fonds gehen von der Rendite ab. */
  sparplan: o => { const r = grow(o.start, o.rate, o.years, o.pct - (o.ter || 0)); return { ...r, real: realOf(r.end, o.years, o.infl || 0) }; },
  /* 2: Welche Rate führt zum Ziel? */
  sparrate: o => { const i = monthly(o.pct), n = Math.round(o.years * 12), end = o.start * (1 + i) ** n, need = Math.max(0, o.target - end), f = i ? ((1 + i) ** n - 1) / i : n, rate = n ? Math.ceil(need / f) : 0; return { rate, ...grow(o.start, rate, o.years, o.pct) }; },
  /* 3: Notgroschen */
  notgroschen: o => { const goal = o.spend * o.months, miss = Math.max(0, goal - o.have); return { goal, miss, n: o.spend ? o.have / o.spend : 0, months: miss ? o.rate > 0 ? Math.ceil(miss / o.rate) : null : 0 }; },
  /* 4: Alles auf einmal oder in Raten? Was noch wartet, bringt den Zins vom Tagesgeld. */
  einmal: o => { const i = monthly(o.pct), j = monthly(o.wait || 0), n = Math.max(1, Math.round(o.months)), all = Math.round(o.sum * (1 + i) ** n); let left = o.sum, v = 0; for (let m = 0; m < n; m++) { const part = o.sum / n; v = (v + part) * (1 + i); left = (left - part) * (1 + j); } const rates = Math.round(v + Math.max(0, left));
    /* Fällt der Kurs in der Zeit stattdessen um so viel, wie er sonst stiege, dreht sich das Bild. */
    const k = monthly(-o.pct); let w = 0, l = o.sum; for (let m = 0; m < n; m++) { w = (w + o.sum / n) * (1 + k); l = (l - o.sum / n) * (1 + j); } return { all, rates, diff: all - rates, down: Math.round(o.sum * (1 + k) ** n), downRates: Math.round(w + Math.max(0, l)) }; },
  /* 5: Zwei Fonds, gleiche Wertentwicklung, verschiedene Kosten */
  fonds: o => { const a = grow(o.start, o.rate, o.years, o.pct - o.terA), b = grow(o.start, o.rate, o.years, o.pct - o.terB); return { a, b, diff: Math.abs(a.end - b.end), put: a.put }; },
  /* 6: Tagesgeld oder Festgeld */
  zins: o => { const n = o.months / 12, t = Math.round(o.sum * ((1 + o.tag / 100) ** n - 1)), f = Math.round(o.sum * ((1 + o.fest / 100) ** n - 1)), net = z => z - Math.round(Math.max(0, z - o.free) * capRate(o.kist || 0)); return { tag: t, fest: f, tagNet: net(t), festNet: net(f), diff: net(f) - net(t), even: o.fest }; },
  /* 7: Vom Ersparten leben */
  entnahme: o => { const i = monthly(o.pct), n = Math.round(o.years * 12), rate = n ? Math.floor(i ? o.have * i / (1 - (1 + i) ** -n) : o.have / n) : 0, keep = Math.floor(o.have * i); let v = o.have, m = 0; if (o.want > 0 && o.want > keep) while (v > 0 && m < 1200) { v = v * (1 + i) - o.want; m++; } return { rate, keep, lasts: !o.want ? null : o.want <= keep ? Infinity : m }; },
  /* 8: Vermögenswirksame Leistungen mit Arbeitnehmersparzulage */
  vl: o => { const fund = o.kind === 'fonds', max = fund ? 40000 : 47000, pct = fund ? .2 : .09, year = (o.boss + o.own) * 12, plus = o.zve <= 4000000 ? Math.ceil(Math.min(year, max) * pct / 100) * 100 : 0, r = grow(0, o.boss + o.own, 7, o.pct); return { year, plus, plusAll: plus * 6, end: r.end + plus * 6, own: o.own * 72, boss: o.boss * 72, best: Math.ceil(max / 12), end6: grow(0, o.boss + o.own, 6, o.pct).end }; },
  /* 9: Altersvorsorgedepot ab 2027: Zulage und Steuervorteil */
  avd: o => { const e = o.rate * 12, ok = e >= 12000, base = ok ? Math.round(Math.min(e, 36000) * .5 + Math.max(0, Math.min(e, 180000) - 36000) * .25) : 0, kids = ok ? o.kids * Math.min(30000, e) : 0, young = ok && o.young ? 20000 : 0, plus = base + kids, ded = Math.min(e, 180000) + plus, tax = Math.max(0, Math.round(ded * o.tax / 100) - plus), i = monthly(o.pct - (o.ter || 0)); let v = young, n = Math.round(o.years * 12);
    for (let m = 1; m <= n; m++) { v = v * (1 + i) + o.rate; if (m % 12 === 0) v += plus; } return { year: e, base, kids, young, plus, tax, end: Math.round(v), put: e * o.years, over: Math.max(0, e - 684000), ok, without: grow(0, o.rate, o.years, o.pct - (o.ter || 0)).end }; },
  /* 10: Was bleibt bei einem Verkauf nach Steuern? */
  verkauf: o => { const gain = o.value - o.cost, tax0 = gain > 0 ? Math.round(gain * (1 - (TFREI[o.art] || 0))) : 0, over = Math.max(0, tax0 - o.free), tax = Math.round(over * capRate(o.kist || 0)); return { gain, taxable: tax0, used: Math.min(o.free, tax0), tax, net: o.value - tax }; },
  /* 11: Neues Geld so verteilen, dass die Aufteilung der Wunschaufteilung näherkommt. Verkauft wird nichts. */
  teilen: o => { const all = o.list.reduce((s, x) => s + x.v, 0) + o.add, gap = o.list.map(x => Math.max(0, all * x.want / 100 - x.v)), sum = gap.reduce((s, x) => s + x, 0), out = o.list.map((x, i) => ({ ...x, add: sum ? Math.round(o.add * gap[i] / sum) : Math.round(o.add * x.want / 100) })); const rest = o.add - out.reduce((s, x) => s + x.add, 0); if (rest && out.length) out.reduce((m, x) => x.add > m.add ? x : m).add += rest; return { all, list: out.map(x => ({ ...x, now: all - o.add ? x.v / (all - o.add) * 100 : 0, then: all ? (x.v + x.add) / all * 100 : 0 })) }; },
  /* 12: Kredit oder Ratenkauf. Der Zins ist der effektive Jahreszins. */
  kredit: o => { const i = monthly(o.pct), n = Math.round(o.months), rate = n ? Math.ceil(i ? o.sum * i / (1 - (1 + i) ** -n) : o.sum / n) : 0, own = o.rate > 0 ? o.rate : rate; let v = o.sum, m = 0, paid = 0; if (own > o.sum * i) while (v > .5 && m < 1200) { const p = Math.min(own, v * (1 + i)); v = v * (1 + i) - p; paid += p; m++; } return { rate, months: m || null, paid: Math.round(paid), cost: m ? Math.round(paid - o.sum) : null, months0: n }; }
};
/* Ratenkauf: Aus Preis, Rate und Laufzeit den effektiven Jahreszins finden. */
function effective(price, rate, months) {
  if (!(rate * months > price)) return 0; let lo = 0, hi = 1; const f = i => rate * (1 - (1 + i) ** -months) / i - price;
  for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2 || 1e-9; if (f(m) > 0) lo = m; else hi = m; } return ((1 + lo) ** 12 - 1) * 100;
}
if (typeof module !== 'undefined') { module.exports = { CALC, grow, realOf, effective, monthly }; Object.assign(globalThis, module.exports); }
