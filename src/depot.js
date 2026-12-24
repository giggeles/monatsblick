/* Depot: Umsätze, Bestand, Gewinn und Kapitalerträge. Ohne Oberfläche. Beträge in Cent, Stückzahlen als Dezimalzahl.
   Ein Umsatz: { id, a: Posten im Vermögen, t: Art, d: Tag, n: Stück, v: Betrag vor Gebühr und Steuer, fee, tax, c, o: nur beim Anfangsbestand der Tag, bis zu dem er alle Zahlungen enthält } */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'));
const TRADE = { kauf: 'Kauf', verkauf: 'Verkauf', div: 'Dividende oder Ausschüttung', zins: 'Zinsen', vorab: 'Vorabpauschale' };
const ART = { etf: 'Aktien-ETF oder Aktienfonds', aktie: 'Einzelne Aktie', misch: 'Mischfonds', immo: 'Immobilienfonds', immoa: 'Immobilienfonds, vor allem Ausland', fonds: 'Anleihen-ETF oder anderer Fonds', rest: 'Anleihe, Zertifikat oder Option' };
/* Teilfreistellung nach § 20 InvStG für Privatanleger. */
const TFREI = { etf: .3, misch: .15, immo: .6, immoa: .8 };
/* Basiszins für die Vorabpauschale eines Jahres. Quellen stehen im README. */
const BASIS = { 2023: .0255, 2024: .0229, 2025: .0253, 2026: .032 };
const artOf = a => a.art || (/etf|fonds|msci|ftse|stoxx|index|world|welt|s&p|sparplan/i.test(a.name) ? 'etf' : 'aktie');
const isFund = a => a.kind === 'depot' && !['aktie', 'rest'].includes(artOf(a));
const tradesOf = (state, id, to = '9999') => state.trades.filter(t => t.a === id && t.d <= to).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : (x.t === 'verkauf') - (y.t === 'verkauf') || (x.c || 0) - (y.c || 0));
const hasUnits = (state, a) => state.trades.some(t => t.a === a.id && t.n);
const near0 = n => Math.abs(n) < 1e-7;
const yearLater = d => { const s = `${+d.slice(0, 4) + 1}${d.slice(4)}`; return validIso(s) ? s : `${+d.slice(0, 4) + 1}-03-01`; };

/* Geht alle Umsätze eines Postens der Reihe nach durch. Verkauft wird immer zuerst, was zuerst gekauft wurde. */
function book(state, a, date = '9999') {
  const r = { lots: [], sales: [], pays: [], paid: 0, back: 0, units: 0, cost: 0, lastBuy: '', miss: 0 };
  for (const t of tradesOf(state, a.id, date)) {
    const units = r.lots.reduce((s, l) => s + l.n, 0), fee = t.fee || 0;
    if (t.t === 'kauf') { r.lots.push({ id: t.id, d: t.d, n: t.n, c: t.v + fee, p: t.v / t.n, vp: 0, o: t.o }); r.paid += t.v + fee; r.lastBuy = t.o || t.d; }
    else if (t.t === 'verkauf') {
      let rest = t.n; const per = (t.v - fee) / t.n, s = { id: t.id, d: t.d, n: t.n, net: t.v - fee, tax: t.tax || 0, gain: 0, vp: 0, parts: [] };
      while (rest > 1e-7 && r.lots.length) {
        const l = r.lots[0], n = Math.min(rest, l.n), f = n / l.n, c = l.c * f, vp = l.vp * f;
        s.parts.push({ d: l.d, n, gain: per * n - c, vp, free: t.d > yearLater(l.d) }); s.gain += per * n - c; s.vp += vp;
        l.n -= n; l.c -= c; l.vp -= vp; rest -= n; if (near0(l.n)) r.lots.shift();
      }
      /* Verkauft ohne passenden Kauf: Der Gewinn dieses Teils ist unbekannt. */
      if (rest > 1e-7) { s.miss = rest; r.miss += rest; }
      s.gain = Math.round(s.gain); s.vp = Math.round(s.vp); r.sales.push(s); r.back += t.v - fee - (t.tax || 0);
    } else {
      if (t.t === 'vorab' && units) for (const l of r.lots) l.vp += t.v * l.n / units;
      r.pays.push(t); if (t.t !== 'vorab') r.back += t.v - (t.tax || 0); else r.back -= t.tax || 0;
    }
  }
  r.units = r.lots.reduce((s, l) => s + l.n, 0); if (near0(r.units)) r.units = 0; r.cost = Math.round(r.lots.reduce((s, l) => s + l.c, 0)); return r;
}
/* Letzter bekannter Kurs: aus einem eingetragenen Wert oder aus einem Kauf oder Verkauf. */
function priceAt(state, a, date) {
  let d = '', p = null; const l = tradesOf(state, a.id, date), at = x => l.reduce((s, t) => t.d > x || !t.n ? s : t.t === 'kauf' ? s + t.n : t.t === 'verkauf' ? s - t.n : s, 0);
  for (const t of l) if (t.n && (t.t === 'kauf' && !t.o || t.t === 'verkauf') && t.d >= d) { d = t.d; p = t.v / t.n; }
  for (const v of a.vals) if (v.d <= date && v.d >= d) { const n = at(v.d); if (n > 1e-7) { d = v.d; p = v.v / n; } }
  if (p === null) { const o = l.find(t => t.o); if (o) p = o.v / o.n; }
  return p === null ? null : { d, p };
}
/* Wert eines Postens mit Stückzahl. Sparraten seit dem letzten Kauf zählen als Geld dazu, bis der Kauf eingetragen ist. */
function unitValue(state, a, date) {
  const b = book(state, a, date), k = priceAt(state, a, date), wait = feedOf(state, a, b.lastBuy, date).reduce((s, t) => s - t.amount, 0);
  return { n: b.units, p: k?.p ?? 0, d: k?.d, wait, v: Math.round(b.units * (k?.p ?? 0)), book: b };
}
const feedOf = (state, a, from, to) => a.feed && from ? state.tx.filter(t => (t.rid === a.feed || t.goal === a.feed) && t.date > from && t.date <= to) : [];
/* Gewinn eines Postens: heute offen, schon verkauft, ausgezahlt. */
function gainOf(state, a, date) {
  const u = unitValue(state, a, date), b = u.book, inc = b.pays.filter(t => t.t !== 'vorab').reduce((s, t) => s + t.v, 0), real = b.sales.reduce((s, x) => s + x.gain, 0);
  return { value: u.v, cost: b.cost, open: u.v - b.cost, real, inc, all: u.v - b.cost + real + inc, paid: b.paid, u };
}
/* Rendite im Jahr: der Zinssatz, zu dem Ein- und Auszahlungen genau den heutigen Wert ergeben. */
function irr(flows, value, date) {
  const f = r => flows.reduce((s, x) => s + x.v * (1 + r) ** (daysBetween(x.d, date) / 365), 0) - value; let lo = -.9999, hi = 20;
  if (!flows.length || f(lo) * f(hi) > 0) return null;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
const flowsIn = (state, a, date) => tradesOf(state, a.id, date).filter(t => t.t !== 'vorab' || t.tax).map(t => ({ d: t.d, v: t.t === 'kauf' ? t.v + (t.fee || 0) : t.t === 'vorab' ? t.tax : -(t.v - (t.fee || 0) - (t.tax || 0)) }));
/* Alle Posten mit Umsätzen zusammen. */
function depotSum(state, date, list = state.assets.filter(a => hasUnits(state, a))) {
  const g = list.map(a => ({ a, ...gainOf(state, a, date) })), flows = list.flatMap(a => flowsIn(state, a, date)).sort((x, y) => x.d < y.d ? -1 : 1), s = k => g.reduce((t, x) => t + x[k], 0), first = flows[0]?.d, value = s('value');
  return { list: g, value, cost: s('cost'), open: s('open'), real: s('real'), inc: s('inc'), all: s('all'), paid: s('paid'), first, irr: first && daysBetween(first, date) >= 365 ? irr(flows, value, date) : null, net: flows.reduce((t, x) => t + x.v, 0) };
}
/* Woche für Woche: Wert des Depots und das Geld, das bis dahin darin steckt. */
function depotLine(state, today, days = 365, list = state.assets.filter(a => hasUnits(state, a) || a.kind === 'depot' || a.kind === 'krypto')) {
  const first = [...state.trades.filter(t => list.some(a => a.id === t.a)).map(t => t.d), ...list.flatMap(a => a.vals.map(v => v.d))].sort()[0]; if (!first) return [];
  const start = addDays(today, -days), from = first > start ? first : start, step = Math.max(7, Math.round(daysBetween(from, today) / 104)), out = [], at = d => ({ d, v: list.reduce((s, a) => s + (assetValue(state, a, d) || 0), 0), in: list.reduce((s, a) => s + putIn(state, a, d), 0) });
  for (let d = from; d < today; d = addDays(d, step)) out.push(at(d)); out.push(at(today)); return out.length > 2 ? out : [];
}
/* Eingezahlt: mit Umsätzen der Einstand, sonst die Angabe des Nutzers und die Sparraten. */
function putIn(state, a, date) {
  /* Bevor es den Posten gab, steckte auch kein Geld darin. */
  const v = assetValue(state, a, date); if (hasUnits(state, a)) { const u = unitValue(state, a, date); return u.book.paid ? u.book.cost + u.wait : v || 0; } if (v === null) return 0;
  return a.paid && date >= a.paid.d ? a.paid.v - feedOf(state, a, a.paid.d, date).reduce((s, t) => s + t.amount, 0) : a.paid ? a.paid.v : v;
}
/* Verteilung als [Name, Wert, Anteil], größte zuerst. */
function spread(state, date, by) {
  const o = {}; for (const a of state.assets) { const v = ['depot', 'krypto', 'tag'].includes(a.kind) ? assetValue(state, a, date) : null; if (v > 0) { const k = by(a); o[k] = (o[k] || 0) + v; } }
  const l = Object.entries(o).sort((x, y) => y[1] - x[1]), all = l.reduce((s, x) => s + x[1], 0); return l.map(([k, v]) => [k, v, v / all]);
}
const bankOf = a => a.bank?.trim() || 'Ohne Bank';

/* ---- Kapitalerträge ---- */
const saverOf = y => taxParams(y).saver;
/* Abgeltungsteuer mit Soli und Kirchensteuer. Die Kirchensteuer mindert dabei ihre eigene Bemessungsgrundlage. */
const capRate = (k = 0) => (1 + .055 + k) / (4 + k);
const churchOf = (state, y) => state.tax.years[y]?.pay?.kist ? ['BW', 'BY'].includes(wayOf(state, y)?.land) ? .08 : .09 : 0;
/* Alle steuerlich wichtigen Ereignisse eines Jahres. net ist der Betrag nach Teilfreistellung. */
function capEvents(state, y, list = state.assets) {
  const out = [];
  for (const a of list) {
    if (a.kind === 'krypto' || !state.trades.some(t => t.a === a.id)) continue;
    const b = book(state, a, `${y}-12-31`), art = a.kind === 'depot' ? artOf(a) : 'zins', tf = a.kind === 'depot' ? TFREI[art] || 0 : 0, own = x => x.d.slice(0, 4) === String(y);
    for (const s of b.sales.filter(own)) { const g = s.gain - s.vp; out.push({ d: s.d, a, t: 'verkauf', id: s.id, pot: art === 'aktie' ? 'aktie' : 'sonst', raw: s.gain, vp: s.vp, net: Math.round(g * (1 - tf)), tax: s.tax, miss: s.miss }); }
    for (const p of b.pays.filter(own)) out.push({ d: p.d, a, t: p.t, id: p.id, pot: 'sonst', raw: p.v, vp: 0, net: Math.round(p.v * (1 - (p.t === 'zins' ? 0 : tf))), tax: p.tax || 0 });
  }
  return out.sort((x, y) => x.d < y.d ? -1 : 1);
}
/* Verrechnet Gewinne mit Verlusten. Aktienverluste nur mit Aktiengewinnen, alles andere mit allem. */
function pots(aktie, sonst, old = { aktie: 0, sonst: 0 }) {
  let A = aktie - old.aktie, O = sonst - old.sonst, la = 0, lo = 0;
  if (A < 0) { la = -A; A = 0; } if (O < 0) { const use = Math.min(A, -O); A -= use; lo = -O - use; O = 0; }
  return { base: A + O, left: { aktie: la, sonst: lo } };
}
const firstCap = state => state.trades.reduce((m, t) => Math.min(m, +t.d.slice(0, 4)), 9999);
/* Verlustvortrag ins Jahr y: eigene Angabe, sonst aus dem Vorjahr gerechnet. */
function lossInto(state, y) { const own = state.tax.years[y]?.pot; if (own) return own; return y - 1 < firstCap(state) ? { aktie: 0, sonst: 0 } : capSum(state, y - 1).left; }
function capSum(state, y) {
  const ev = capEvents(state, y), s = (l, k) => l.reduce((t, e) => t + e[k], 0), of = p => ev.filter(e => e.pot === p), aktie = s(of('aktie'), 'net'), sonst = s(of('sonst'), 'net'), old = lossInto(state, y), r = pots(aktie, sonst, old), saver = saverOf(y), used = Math.min(saver, r.base), rate = capRate(churchOf(state, y)), tax = s(ev, 'tax');
  const over = r.base - used, due = Math.round(over * rate);
  return { ev, aktie, sonst, old, left: r.left, base: r.base, saver, used, rest: saver - used, over, due, tax, back: Math.max(0, tax - due), open: Math.max(0, due - tax), miss: ev.some(e => e.miss) };
}
/* Für die Steuererklärung: eigene Angabe geht vor, sonst zählen die Umsätze. */
function capFor(state, y) { const own = state.tax.years[y]?.cap; if (own) return own; if (!state.trades?.length) return null; const c = capSum(state, y); return c.ev.length ? { gain: c.base, tax: c.tax, abroad: false, auto: true } : null; }

/* Freistellungsaufträge: je Bank erteilt, davon genutzt, Vorschlag nach den Erträgen der letzten zwölf Monate. */
function orders(state, y, today) {
  const banks = [...new Set([...state.fsa.map(f => f.b), ...state.assets.filter(a => ['depot', 'tag'].includes(a.kind) && a.bank).map(bankOf)])], from = addDays(today, -365);
  const l = banks.map(b => {
    const as = state.assets.filter(a => bankOf(a) === b), ev = capEvents(state, y, as), p = pots(...['aktie', 'sonst'].map(k => ev.filter(e => e.pot === k).reduce((s, e) => s + e.net, 0))), v = state.fsa.find(f => f.b === b)?.v || 0;
    const run = [y - 1, y].flatMap(j => capEvents(state, j, as)).filter(e => e.d > from && e.d <= today && e.t !== 'verkauf').reduce((s, e) => s + e.net, 0), vor = as.reduce((s, a) => s + (vorab(state, a, y, today)?.net || 0), 0);
    return { b, v, base: p.base, used: Math.min(v, p.base), miss: Math.max(0, p.base - v), exp: Math.max(0, run + vor) };
  }), saver = saverOf(y), given = l.reduce((s, x) => s + x.v, 0), need = l.reduce((s, x) => s + x.exp, 0);
  /* Vorschlag in ganzen Euro. Was übrig bleibt, bekommt die Bank mit den höchsten Erträgen. */
  if (need > 0) { let rest = saver; for (const x of l) { x.tip = Math.min(rest, Math.ceil((need > saver ? x.exp / need * saver : x.exp) / 100) * 100); rest -= x.tip; } if (rest) l.reduce((m, x) => x.exp > m.exp ? x : m).tip += rest; }
  return { l, saver, given, over: Math.max(0, given - saver) };
}
/* Vorabpauschale für das Jahr y, fällig am ersten Werktag des Folgejahres. Käufe im Jahr zählen anteilig je Monat. */
function vorab(state, a, y, today) {
  const z = BASIS[y]; if (!z || !isFund(a) || !hasUnits(state, a)) return null; const end = `${y}-12-31` < today ? `${y}-12-31` : today, b = book(state, a, end), k1 = priceAt(state, a, end); if (!b.units || !k1) return null;
  const k0 = priceAt(state, a, `${y}-01-01`), div = b.pays.filter(t => t.t === 'div' && t.d.slice(0, 4) === String(y)).reduce((s, t) => s + t.v, 0) / b.units; let v = 0;
  for (const l of b.lots) { const neu = l.d.slice(0, 4) === String(y), p0 = neu ? l.p : k0?.p ?? l.p, m = neu ? 13 - +l.d.slice(5, 7) : 12, basic = p0 * z * .7 * m / 12; v += Math.max(0, Math.min(basic, Math.max(0, k1.p - p0) + div) - div) * l.n; }
  v = Math.round(v); return { v, net: Math.round(v * (1 - (TFREI[artOf(a)] || 0))) };
}
/* Wie viele Anteile füllen den Rest des Pauschbetrags? Rechnet mit den ältesten Anteilen zuerst. */
function fillRest(state, a, today, rest) {
  const u = unitValue(state, a, today), tf = a.kind === 'depot' ? TFREI[artOf(a)] || 0 : 0; let need = rest, n = 0, g = 0;
  for (const l of u.book.lots) { const per = (u.p - (l.c + l.vp) / l.n) * (1 - tf), all = per * l.n; if (all < need) { n += l.n; g += all; need -= all; continue; } const x = need / per; n += x; g += need; need = 0; break; }
  return g > 0 && n > 0 ? { n, v: Math.round(n * u.p), gain: Math.round(g), all: n >= u.n - 1e-7 } : null;
}
/* Krypto: private Verkäufe innerhalb eines Jahres. Bis zur Freigrenze steuerfrei, darüber zählt alles. */
const cryptoFree = y => +y < 2024 ? 60000 : 100000;
function coinYear(state, y, today) {
  const as = state.assets.filter(a => a.kind === 'krypto' && hasUnits(state, a)), lots = [], sales = []; let gain = 0, free = 0;
  for (const a of as) { const p = priceAt(state, a, today)?.p || 0; for (const l of book(state, a, today).lots) lots.push({ a, d: l.d, n: l.n, on: addDays(yearLater(l.d), 1), open: Math.round(l.n * p - l.c) }); for (const s of book(state, a, `${y}-12-31`).sales) if (s.d.slice(0, 4) === String(y)) { for (const x of s.parts) x.free ? free += x.gain : gain += x.gain; sales.push({ a, ...s }); } }
  gain = Math.round(gain); const lim = cryptoFree(y); return { any: as.length > 0, lots: lots.sort((x, y) => x.on < y.on ? -1 : 1), sales, gain, free: Math.round(free), lim, rest: Math.max(0, lim - 1 - Math.max(0, gain)), tax: gain >= lim ? gain : 0 };
}
/* Ziel „von den Erträgen leben“: nötiges Vermögen und wie lange es bei gleicher Sparrate dauert. */
function freedom(have, rate, spend, pct, out) {
  const goal = out > 0 ? Math.round(spend * 12 / (out / 100)) : 0, i = (1 + pct / 100) ** (1 / 12) - 1; let v = have, m = 0;
  while (v < goal && m < 960) { v = v * (1 + i) + rate; m++; }
  return { goal, part: goal ? Math.min(1, Math.max(0, have) / goal) : 0, months: v >= goal ? m : null, now: Math.round(Math.max(0, have) * out / 1200) };
}
/* ---- Umsätze anlegen und prüfen ---- */
const sameTrade = (x, y) => x.a === y.a && x.t === y.t && x.d === y.d && x.v === y.v && (x.n || 0) === (y.n || 0);
/* Der erste Umsatz eines Postens braucht den Bestand davor, sonst fehlte er in Wert und Gewinn. n und v kann der Nutzer selbst angeben. */
function opening(state, a, d, n = a.qty, v = null) {
  if (!n || hasUnits(state, a)) return null; const vals = [...a.vals].sort((x, y) => x.d < y.d ? -1 : 1), last = vals.at(-1), day = [a.paid?.d, vals[0].d, addDays(d, -1)].filter(Boolean).sort()[0];
  v ??= a.paid ? a.paid.v - feedOf(state, a, a.paid.d, last.d).reduce((s, t) => s + t.amount, 0) : Math.abs(last.v);
  return { id: uid(), a: a.id, t: 'kauf', d: day, n, v, fee: 0, tax: 0, o: last.d, c: 0 };
}
function checkTrades(l, fail, assets) {
  if (l == null) return []; if (!Array.isArray(l)) fail(); const id = x => /^[a-z0-9]+$/i.test(x), amt = v => v == null || (Number.isSafeInteger(v) && v >= 0 && v < 1e12);
  for (const t of l) if (!id(t.id) || !id(t.a) || !Object.hasOwn(TRADE, t.t) || !validIso(t.d) || !Number.isSafeInteger(t.v) || !amt(t.v) || !amt(t.fee) || !amt(t.tax) || (['kauf', 'verkauf'].includes(t.t) ? !(Number.isFinite(t.n) && t.n > 0) : t.n != null && !Number.isFinite(t.n)) || (t.c != null && !Number.isFinite(t.c)) || (t.o != null && !validIso(t.o))) fail();
  return l.filter(t => assets.some(a => a.id === t.a));
}
const checkFsa = l => Array.isArray(l) ? l.filter(f => f && typeof f.b === 'string' && f.b && Number.isSafeInteger(f.v) && f.v >= 0) : [];
if (typeof module !== 'undefined') { module.exports = { TRADE, ART, TFREI, BASIS, artOf, isFund, tradesOf, hasUnits, book, priceAt, unitValue, gainOf, irr, depotSum, depotLine, putIn, spread, bankOf, saverOf, capRate, capEvents, pots, lossInto, capSum, capFor, orders, vorab, fillRest, coinYear, freedom, sameTrade, opening, checkTrades, checkFsa }; Object.assign(globalThis, module.exports); }
