/* Einblicke: Tempo im Monat, Verlauf gegen sonst, Geldfluss, Kalender, Kurz-Check, Budgets mit Übertrag, Sammlungen, Berichte, Zukunft. Ohne Oberfläche. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'), require('./sonder.js'), require('./vermoegen.js'));
const sumBy = (l, f) => l.reduce((a, x) => a + f(x), 0), between = (t, a, b) => t.date >= a && t.date <= b;
const isIn = t => INCOME.includes(t.cat), isSave = t => t.cat === 'sparen', isFree = t => !t.rid && !isIn(t) && !isSave(t);

/* ---- Tempo: Wie viel vom freien Geld ist weg, wie viel vom Monat ist vorbei? ---- */
function paceOf(state, ym, today) {
  const s = summary(state, ym, today), len = daysBetween(s.from, s.to) + 1, gone = Math.max(0, Math.min(len, daysBetween(s.from, today) + 1)), pot = s.free + s.spent, time = gone / len, used = pot > 0 ? Math.max(0, s.spent / pot) : s.spent > 0 || pot < 0 ? 1 : 0;
  return { s, len, gone, pot, time, used, ahead: Math.round(pot * time) - s.spent };
}
/* Feste Zahlungen je Tag des Monats, für die Marken im Kalender. */
function daysOf(state, ym, today) {
  const { from, to } = period(ym, startOf(state)), out = [], at = {};
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(at[d] = { date: d, spent: 0, in: 0, tx: [], open: [] });
  for (const t of state.tx) if (at[t.date]) { const o = at[t.date]; o.tx.push(t); if (isIn(t)) o.in += t.amount; else if (!isSave(t)) o.spent -= t.amount; }
  for (const u of upcoming(state, today > from ? today : from, to)) if (at[u.date]) at[u.date].open.push(u.r);
  return out;
}

/* ---- Verlauf der freien Ausgaben, dazu der Schnitt der letzten bis zu drei Monate ---- */
function monthCurve(state, ym, today) {
  const start = startOf(state), line = m => { const p = period(m, start), n = daysBetween(p.from, p.to) + 1, a = Array(n).fill(0); let any = 0; for (const t of state.tx) if (isFree(t) && between(t, p.from, p.to)) { a[daysBetween(p.from, t.date)] -= t.amount; any++; } for (let i = 1; i < n; i++) a[i] += a[i - 1]; return any ? a : null; };
  const p = period(ym, start), n = daysBetween(p.from, p.to) + 1, now = Math.min(n, daysBetween(p.from, today) + 1), own = line(ym) || Array(n).fill(0), past = [1, 2, 3].map(i => line(shiftMonth(ym, -i))).filter(Boolean);
  const usual = past.length ? Array.from({ length: n }, (_, i) => Math.round(sumBy(past, a => a[Math.min(a.length - 1, i)]) / past.length)) : null;
  return { from: p.from, n, now, own: own.slice(0, now), usual, months: past.length, diff: usual && now > 0 ? own[now - 1] - usual[now - 1] : null };
}

/* ---- Geldfluss und Händler ---- */
function flow(state, from, to) {
  const inc = {}, fix = {}, free = {}; let save = 0;
  for (const t of state.tx) {
    if (!between(t, from, to)) continue;
    if (isIn(t)) { const k = t.bonus ? BONUS[t.bonus.k].name : t.cat === 'gehalt' ? 'Gehalt' : t.note || 'Andere Einnahmen'; inc[k] = (inc[k] || 0) + t.amount; }
    else if (isSave(t)) save -= t.amount;
    else { const o = t.rid ? fix : free; o[t.cat] = (o[t.cat] || 0) - t.amount; }
  }
  const list = o => Object.entries(o).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), total = sumBy(list(inc), x => x[1]), out = sumBy(list(fix), x => x[1]) + sumBy(list(free), x => x[1]);
  return { inc: list(inc), fix: list(fix), free: list(free), save: Math.max(0, save), total, out, left: total - out - Math.max(0, save) };
}
function shops(state, from, to) {
  const o = {};
  for (const t of state.tx) if (isFree(t) && t.note && between(t, from, to)) { const k = norm(t.note), x = o[k] ||= { key: k, name: t.note, sum: 0, n: 0 }; x.sum -= t.amount; if (!t.of) x.n++; }
  return Object.values(o).filter(x => x.sum > 0).sort((a, b) => b.sum - a.sum);
}

/* ---- Kurz-Check ---- */
/* Tage ohne eigenen Eintrag seit dem letzten Check, höchstens zwei Wochen zurück. Der heutige Tag läuft noch und zählt nicht. */
function openDays(state, today) {
  if (!state.check) return [];
  const has = new Set(state.tx.filter(t => !t.auto).map(t => t.date)), first = addDays(today, -14), out = [];
  for (let d = addDays(state.check.done, 1); d < today; d = addDays(d, 1)) if (d >= first && !has.has(d)) out.push(d);
  return out;
}
/* Strichliste: So viele Tage in Folge, bis gestern, blieb die Ausgabe unter dem Tagesbetrag vom Morgen. Ein Tag zählt nur, wenn er festgehalten ist: mit einer eigenen Buchung oder über den Kurz-Check. */
function serie(state, today) {
  if (!state.check) return { n: 0, heute: false };
  const own = new Set(), sum = {}, pot = {}; for (const t of state.tx) { if (!t.auto) own.add(t.date); if (isFree(t)) sum[t.date] = (sum[t.date] || 0) - t.amount; }
  const ok = d => {
    const ym = periodOf(d, startOf(state)), p = pot[ym] ||= (s => ({ from: s.from, to: s.to, v: s.free + s.spent }))(summary(state, ym, today)); if (p.v <= 0) return false;
    let gone = 0; for (let x = p.from; x < d; x = addDays(x, 1)) gone += sum[x] || 0; return (sum[d] || 0) <= Math.max(0, (p.v - gone) / (daysBetween(d, p.to) + 1));
  };
  let n = 0, d = addDays(today, -1); while (n < 400 && (own.has(d) || (d >= state.check.since && d <= state.check.done)) && ok(d)) { n++; d = addDays(d, -1); }
  return { n, heute: ok(today) };
}
/* Auf ganze Euro gerundet geht eine Rechnung oft um einen Euro nicht auf. Der Rest geht dorthin, wo am meisten gerundet wurde.
   l: Beträge in Cent mit Vorzeichen, Ergebnis: volle Euro in Cent, deren Summe die gerundete Summe ist. */
function ganz(l) {
  const r = l.map(v => Math.round(v / 100)), sum = a => a.reduce((x, y) => x + y, 0), e = Math.round(sum(l) / 100) - sum(r), d = Math.sign(e), o = l.map((v, i) => [d * (v / 100 - r[i]), i]).sort((a, b) => b[0] - a[0]);
  for (let i = 0; i < Math.abs(e); i++) r[o[i % o.length][1]] += d; return r.map(v => v * 100);
}
/* Was sich oft wiederholt, mit dem mittleren Betrag. Gleicher Wochentag zählt mehr, heute schon Eingetragenes fällt weg. */
function usual(state, today, n = 4) {
  const o = {}, wd = d => toDate(d).getDay();
  for (const t of state.tx) if (isFree(t) && t.note && t.amount < 0 && !t.set && Math.abs(daysBetween(t.date, today)) <= 90) { const k = norm(t.note), x = o[k] ||= { key: k, name: t.note, cat: t.cat, last: '', l: [], score: 0 }; x.l.push(-t.amount); x.score += (wd(t.date) === wd(today) ? 2 : 1) * (daysBetween(t.date, today) <= 30 ? 2 : 1); if (t.date === today) x.on = true; if (t.date >= x.last) { x.last = t.date; x.cat = t.cat; x.name = t.note; x.acc = t.acc || null; } }
  return Object.values(o).filter(x => x.l.length >= 3 && !x.on).sort((a, b) => b.score - a.score).slice(0, n).map(x => { const l = x.l.sort((a, b) => a - b); return { key: x.key, name: x.name, cat: x.cat, acc: x.acc && accountsOf(state).some(a => a.id === x.acc) ? x.acc : null, amount: l[l.length >> 1] }; });
}

/* Mehrere Zeilen auf einmal, je Zeile eine Buchung. dup: steht genau so schon drin, auch weiter oben im Text. */
function parseLines(text, today, state) {
  const seen = new Set();
  return text.split(/\r?\n/).map(s => s.replace(/,?\s*(um\s+)?\d{1,2}:\d\d(:\d\d)?(\s*Uhr)?/i, ' ').replace(/[;|\t]+/g, ' ').trim()).filter(Boolean).slice(0, 200).map(line => {
    const p = parseQuick(line, today), w = payWith(state, p.note), g = guessCat(w.note, state.rules), inc = p.plus || INCOME.includes(g), date = p.date || today, amount = p.amount ? inc ? p.amount : -p.amount : null, key = `${date} ${amount} ${norm(w.note)}`, dup = amount !== null && (seen.has(key) || state.tx.some(t => t.date === date && t.amount === amount && norm(t.note) === norm(w.note)));
    seen.add(key); return { amount, date, note: w.note.slice(0, 80), acc: w.acc || lastAcc(state, w.note), cat: inc ? INCOME.includes(g) ? g : 'einnahme' : g && !INCOME.includes(g) ? g : 'sonst', dup };
  });
}

/* ---- Budgets: verfallend oder mit Übertrag, dazu Umschichten im laufenden Monat ---- */
const shiftOf = (state, ym, c) => state.shift[ym]?.[c] || 0;
/* Übertrag: Rest oder Überzug aller Monate ab dem Startmonat, gerechnet mit dem heutigen Budget. */
function carryOf(state, c, ym, today) {
  const from = state.settings.roll; if (!from || !state.budgets[c]) return 0;
  let sum = 0; for (let m = from, i = 0; m < ym && i < 60; m = shiftMonth(m, 1), i++) { const s = summary(state, m, today); if (s.tx.length) sum += state.budgets[c] + shiftOf(state, m, c) - (s.cats[c] || 0); }
  return sum;
}
function budgetsOf(state, ym, today) {
  const s = summary(state, ym, today), len = daysBetween(s.from, s.to) + 1, time = s.current ? (daysBetween(s.from, today) + 1) / len : 1;
  return Object.entries(state.budgets).map(([c, base]) => { const carry = carryOf(state, c, ym, today), shift = shiftOf(state, ym, c), total = Math.max(0, base + carry + shift), used = Math.max(0, s.cats[c] || 0); return { c, base, carry, shift, total, used, left: total - used, time }; });
}
/* Was von „Noch frei“ schon für Budgets gedacht ist. Verträge, die noch kommen, sind dort bereits abgezogen. */
function reservedOf(state, ym, today) {
  const open = {}; for (const { r } of summary(state, ym, today).open) if (r.amount < 0) open[r.cat] = (open[r.cat] || 0) - r.amount;
  return sumBy(budgetsOf(state, ym, today), b => Math.max(0, b.left - (open[b.c] || 0)));
}

/* ---- Verträge: Preisänderungen ---- */
function priceChanges(state, today, since = addDays(today, -365)) {
  const out = [];
  for (const r of state.rec) {
    if (r.amount >= 0 || r.cat === 'sparen' || (r.until && r.until < today)) continue;
    const l = state.tx.filter(t => t.rid === r.id && t.date <= today).sort((a, b) => a.date < b.date ? -1 : 1), pay = [...l.map(t => ({ d: t.date, a: -t.amount })), { d: r.next, a: -r.amount }]; let hit = null;
    for (let i = 1; i < pay.length; i++) if (pay[i].a !== pay[i - 1].a && pay[i].d >= since) hit = { r, d: pay[i].d, from: pay[i - 1].a, to: pay[i].a };
    if (hit && hit.to !== hit.from) out.push({ ...hit, year: perMonth({ ...r, amount: hit.to - hit.from }) * 12 });
  }
  return out.sort((a, b) => b.year - a.year);
}

/* ---- Sammlungen: eine Reise oder ein Projekt über alle Kategorien ---- */
const setFor = (state, date) => state.sets.find(x => x.from && date >= x.from && (!x.to || date <= x.to));
function setInfo(state, id) {
  const x = state.sets.find(s => s.id === id), tx = state.tx.filter(t => t.set === id).sort((a, b) => a.date < b.date ? 1 : -1), cats = {}; let sum = 0;
  for (const t of tx) { sum -= t.amount; if (t.amount < 0) cats[t.cat] = (cats[t.cat] || 0) - t.amount; }
  const ds = tx.map(t => t.date).sort(), a = x.from || ds[0], b = x.to || ds.at(-1), days = a && b ? Math.max(1, daysBetween(a, b) + 1) : 1;
  return { x, tx, sum, cats: Object.entries(cats).sort((p, q) => q[1] - p[1]), days, perDay: Math.round(sum / days) };
}

/* ---- Berichte ---- */
function report(state, ym, today) {
  const s = summary(state, ym, today), av = averages(state, ym, today), prev = summary(state, shiftMonth(ym, -1), today), out = s.fix + s.spent, usualOut = sumBy(Object.values(av.cats), v => v), end = s.to < today ? s.to : today;
  const diffs = [...new Set([...Object.keys(s.cats), ...Object.keys(av.cats)])].map(c => ({ c, now: s.cats[c] || 0, d: (s.cats[c] || 0) - (av.cats[c] || 0) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)), bigs = s.tx.filter(isFree).sort((a, b) => a.amount - b.amount), quiet = new Set(s.tx.filter(isFree).map(t => t.date));
  return { ym, s, prev: prev.tx.length ? prev : null, out, left: s.income - out - s.saved, usual: av.n ? usualOut : null, months: av.n, diffs, big: bigs[0] || null, shops: shops(state, s.from, s.to), fixShare: s.income ? s.fix / s.income : null, free: daysBetween(s.from, end) + 1 - quiet.size, prices: priceChanges(state, end, s.from).filter(p => p.d <= s.to), rate: s.income ? (s.income - out) / s.income : null, wealth: wealthChange(state, addDays(s.from, -1), end) };
}
/* Letzter abgeschlossener Monat mit Buchungen, dessen Bericht noch nicht angesehen ist. */
function dueReport(state, today) {
  const ym = shiftMonth(periodOf(today, startOf(state)), -1), s = summary(state, ym, today);
  return s.tx.some(t => !t.auto) && !state.closed[ym] ? ym : null;
}
function yearReport(state, y, today) {
  const from = `${y}-01-01`, to = `${y}-12-31`, end = to < today ? to : today, f = flow(state, from, to), tx = state.tx.filter(t => between(t, from, to)), months = Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`).map(ym => { const l = tx.filter(t => t.date.slice(0, 7) === ym); return { ym, in: sumBy(l.filter(isIn), t => t.amount), out: -sumBy(l.filter(t => !isIn(t) && !isSave(t)), t => t.amount) }; }), cats = {};
  for (const [c, v] of [...f.fix, ...f.free]) cats[c] = (cats[c] || 0) + v;
  return { y, f, n: tx.length, months, active: months.filter(m => m.in || m.out).length, cats: Object.entries(cats).sort((a, b) => b[1] - a[1]), shops: shops(state, from, to), big: tx.filter(isFree).sort((a, b) => a.amount - b.amount)[0] || null, bonus: sumBy(tx.filter(t => t.bonus), t => t.amount), prices: priceChanges(state, end, from), wealth: wealthChange(state, `${y - 1}-12-31`, end) };
}

/* ---- Zukunft ---- */
const GROW = ['depot', 'krypto', 'rente'], LIQUID = ['giro', 'tag', 'bar', 'ziel'];
/* Vermögen Monat für Monat. extra: zusätzliche Rate, ret: angenommene Rendite im Jahr in Prozent, nur auf Depots und Sparpläne. */
function future(state, today, { years = 10, extra = 0, ret = 0 } = {}) {
  const w = wealthAt(state, today), grow = new Set(state.assets.filter(a => GROW.includes(a.kind)).map(a => a.feed).filter(Boolean)), debt = new Set(state.assets.filter(a => a.kind === 'schuld').map(a => a.feed).filter(Boolean)), act = state.rec.filter(r => !r.until);
  let inv = sumBy(w.filter(x => GROW.includes(x.kind)), x => x.v), rest = sumBy(w, x => x.v) - inv, gain = 0, owe = -sumBy(w.filter(x => x.kind === 'schuld'), x => x.v);
  const rInv = -sumBy(act.filter(r => grow.has(r.id)), perMonth) + extra, rSave = -sumBy(act.filter(r => r.cat === 'sparen' && !grow.has(r.id)), perMonth), rDebt = -sumBy(act.filter(r => debt.has(r.id)), perMonth), q = Math.pow(1 + ret / 100, 1 / 12) - 1, pts = [{ m: 0, v: inv + rest, paid: inv + rest }], start = inv + rest; let paid = start;
  for (let m = 1; m <= years * 12; m++) { const g = inv * q, d = Math.min(owe, rDebt); gain += g; inv += g + rInv; rest += rSave + d; owe -= d; paid += rInv + rSave + d; pts.push({ m, v: Math.round(inv + rest), paid: Math.round(paid) }); }
  return { pts, start, rate: rInv + rSave + rDebt, gain: Math.round(gain), end: pts.at(-1).v };
}
/* Notgroschen: Wie viele Monate reicht das verfügbare Geld bei den Ausgaben der letzten Monate? */
function runway(state, today) {
  const cash = sumBy(wealthAt(state, today).filter(x => LIQUID.includes(x.kind)), x => Math.max(0, x.v)), ym = periodOf(today, startOf(state)), l = [1, 2, 3].map(i => summary(state, shiftMonth(ym, -i), today)).filter(s => s.tx.length); if (!l.length) return null;
  const month = sumBy(l, s => s.fix + s.spent) / l.length; return month > 0 && cash > 0 ? { cash, month: Math.round(month), n: cash / month } : null;
}

/* ---- Prüfung beim Laden einer Sicherung ---- */
const YM = /^\d{4}-\d\d$/, okId = x => /^[a-z0-9]+$/i.test(x), okAmt = Number.isSafeInteger;
function checkInsight(o) {
  const c = o.check, sets = Array.isArray(o.sets) ? o.sets.filter(s => s && okId(s.id) && typeof s.name === 'string' && (!s.from || validIso(s.from)) && (!s.to || validIso(s.to)) && (s.limit == null || okAmt(s.limit))) : [], shift = {};
  for (const [ym, l] of Object.entries(o.shift || {})) if (YM.test(ym) && l) { const x = Object.entries(l).filter(([k, v]) => Object.hasOwn(CATS, k) && okAmt(v)); if (x.length) shift[ym] = Object.fromEntries(x); }
  return { check: c && validIso(c.done) && validIso(c.since) ? { done: c.done, since: c.since } : null, sets, shift, closed: Object.fromEntries(Object.keys(o.closed || {}).filter(k => /^\d{4}(-\d\d)?$/.test(k)).map(k => [k, 1])) };
}
if (typeof module !== 'undefined') { module.exports = { ganz, serie, sumBy, isIn, isSave, isFree, paceOf, daysOf, monthCurve, flow, shops, openDays, usual, parseLines, carryOf, budgetsOf, reservedOf, priceChanges, setFor, setInfo, report, dueReport, yearReport, future, runway, checkInsight }; Object.assign(globalThis, module.exports); }
