/* Gehaltsabrechnung und Lohnsteuerbescheinigung lesen und verbuchen. Ohne Oberfläche. Nutzt die Zeilen aus lesen.js.
   Jeder Anbieter setzt die Abrechnung anders. Gesucht werden daher die Beschriftungen, der Wert steht rechts daneben oder darunter.
   Die Gegenprobe Brutto minus Abzüge gleich Netto zeigt, ob alles richtig gelesen ist. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'), require('./sonder.js'), require('./lesen.js'), require('./bon.js'));
const SLIP = {
  gross: [/gesamt[-\s]?brutto|brutto[-\s]?gesamt|summe (der )?brutto\w*/i, /brutto[-\s]?(lohn|gehalt|entgelt|verdienst)\b/i, /(?<![a-zäöü-])brutto(?=\s{2}|\s+[\d€]|\s*$)/i],
  tgross: [/steuer(pflichtiges|pfl\.?|liches|l\.)?[-\s]?brutto|lohnsteuer[-\s]?brutto|(?<![a-z])(l?st)\.?[-\s]?brutto/i],
  lst: [/lohnsteuer(?![-\s]?(brutto|klasse|bescheinigung|tage|merkmal|pflicht|freibetrag|abzug|hilfe|jahr))|(?<![a-z-])lst\b(?!\.?[-\s]?brutto)/i],
  soli: [/solidarit[a-zäöü]*(-?\s?zuschlag)?|(?<![a-z])soli(-?zuschlag)?\b|(?<![a-z])solz\b/i], kist: [/kirchensteuer(?!satz|-?\s?merkmal)|(?<![a-z])ki\.?-?st\b/i],
  kv: [/krankenversicherung|kv[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])kv(?![a-z%\/-]|\s?(brutto|pfl|zuschuss|%))/i], rv: [/rentenversicherung|rv[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])rv(?![a-z%\/-]|\s?(brutto|pfl|nummer|nr|%))/i],
  av: [/arbeitslosenversicherung|av[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])av(?![a-z%\/-]|\s?(brutto|pfl|%))/i], pv: [/pflegeversicherung|pv[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])pv(?![a-z%\/-]|\s?(brutto|pfl|%))/i],
  net: [/gesetzl[a-z]*\.?\s?netto|netto[-\s]?(verdienst|lohn|gehalt|entgelt|gesamt)\b|gesamt[-\s]?netto/i, /(?<![a-zäöü-])netto(?=\s{2}|\s+[\d€]|\s*$)/i],
  out: [/auszahlungs?[-\s]?betrag|überweisungs[-\s]?betrag|zahl[-\s]?betrag|auszahlung(?!s)|(?<![a-z])überweisung(?![a-z])|bank[-\s]?überweisung/i]
};
const DUTY = ['lst', 'soli', 'kist', 'rv', 'kv', 'av', 'pv'], YTDHEAD = /verdienstbescheinigung|jahressummen?|jahreswerte|aufgelaufene?|kumuli[a-z]*|summen? (lfd\.?|laufendes) jahr/i, YTDCOL = /jahr(es)?(summen?|werte?|betrag)?\b|kumul[a-z]*|aufgel[a-z.]*|\bytd\b/i;
const PAYK = [['ticket', /job-?\s?ticket|deutschland-?\s?ticket|d-ticket|firmenticket|monatskarte/i], ['fahrt', /fahrt?-?\s?(kosten|geld)|fahrgeld|wegegeld|fahrten? wohn|pendlerzu/i], ['weihnacht', /weihnacht|jahressonder|13\.\s?(monats)?(gehalt|lohn|entgelt)/i], ['urlaub', /urlaubsgeld|zus[a-zä.]* urlaubs?/i], ['nach', /nachzahlung/i], ['praemie', /prämie|bonus|tantieme|provision|erfolgsbeteil|gewinnbeteil|ergebnisbeteil/i], ['sonst', /einmal-?\s?zahlung|sonderzahlung|sonderzuwendung|transformationsgeld|zusatzgeld|t-zug/i]];
const LONGMON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
function slipMonth(lines, today) {
  const ok = (y, m) => { const s = `${y}-${pad(m)}`; return m >= 1 && m <= 12 && y > 2000 && s <= shiftMonth(today.slice(0, 7), 1) ? s : null; }, word = new RegExp(`(?<![a-zäöü])(${MONRE})[a-zäöü]*\\.?\\s*[-/']?\\s*(20\\d\\d)(?!\\d)`, 'i');
  const tries = [t => /abrechnung|nachweis|bezüge|monat|zeitraum|periode|für|verdienst|entgelt/i.test(t) && t.match(word), t => t.match(word)];
  for (const f of tries) for (const l of lines) { const m = f(l.t); const s = m && ok(+m[2], MON[m[1].toLowerCase()]); if (s) return s; }
  for (const l of lines) { const m = l.t.match(/(?<![\d.])(\d{1,2})\s?[./]\s?(20\d\d)(?!\d)/), s = m && ok(+m[2], +m[1]); if (s) return s; }
  for (const l of lines) { const m = l.t.match(/(\d{2})\.(\d{2})\.(20\d\d)\s*(?:bis|-|–)\s*\d{2}\.\2\.\3/), s = m && ok(+m[3], +m[2]); if (s) return s; }
  return null;
}
function readSlip(pages, today) {
  const lines = pages.flatMap((p, n) => toLines(p).map(l => ({ ...l, p: n }))), words = t => /[a-zäöü]{4,}/i.test(t.replace(/EUR|laufend|monat/gi, ''));
  const heads = lines.flatMap((l, n) => { const m = l.t.match(YTDHEAD); return m ? [{ n, p: l.p, y: l.y, alone: !moneys(l).length && !/betrag|bezeichnung|monat(?![a-zäöü])|(?<![a-z])eur(?![a-z])/i.test(l.t) }] : []; }), colY = lines.filter(l => !moneys(l).length).flatMap(l => [...l.t.matchAll(/\S+(?: \S+)*/g)].filter(m => YTDCOL.test(m[0]) && m[0].length < 24).map(m => ({ p: l.p, y: l.y, ...at(l, m.index, m.index + m[0].length) })));
  const hit = {}, year = {};
  const isYear = (l, m) => colY.some(c => c.p === l.p && c.y < l.y && m.x2 > c.x - 4 && m.x < c.x2 + 6);
  for (const [k, res] of Object.entries(SLIP)) res.forEach((re, rank) => lines.forEach((l, n) => {
    for (const m of l.t.matchAll(new RegExp(re.source, 'gi'))) {
      const i = m.index, j = i + m[0].length, near = l.t.slice(Math.max(0, i - 14), j + 16);
      if (/arbeitgeber|(?<![a-z])ag(?![a-z])/i.test(near.replace(m[0], ' ')) || /freibetrag|übertrag/i.test(near)) continue;
      const ms = moneys(l).filter(x => x.i >= j - 1), before = [], extra = /sonst|einmal|ebz|zusatz|kinderl|(?<![a-z])ez(?![a-z])|s\.\s?b\./i.test(l.t.slice(i, j + 22).split(/\s{2}/)[0]) ? 1 : 0; let from = j; const gap = l.t.indexOf('  ', j); if (gap > 0 && !ms.some(x => x.i < gap)) from = gap;
      for (const x of ms) { if (words(l.t.slice(from, x.i)) && !(extra && !before.length)) break; before.push(x); from = x.j; }
      let vals = before.map(x => ({ ...x, yr: isYear(l, x) }));
      /* Kopfzeile mit mehreren Beschriftungen: Der Wert steht darunter. */
      if (!vals.length && !moneys(l).length) {
        const box = at(l, i, j);
        /* Laufender Lohn und Einmalzahlung stehen oft in zwei Zeilen untereinander, dann zählt die Summe. */
        let y0 = l.y; for (const b of lines.slice(n + 1, n + 6)) { if (b.p !== l.p || b.y - y0 > (vals.length ? 1.9 : 3.4) * l.h || words(b.t)) break; const o = moneys(b).filter(x => x.x2 > box.x - 10 && x.x < box.x2 + 16).sort((p, q) => Math.abs(p.x2 - box.x2) - Math.abs(q.x2 - box.x2))[0]; if (o && vals.length) vals[0].v += o.v; else if (o) vals = [{ ...o, yr: isYear(b, o) }]; if (o || !vals.length) y0 = b.y; }
      }
      if (!vals.length) continue;
      const late = !['net', 'out'].includes(k) && heads.some(h => h.p === l.p && h.alone && l.y > h.y), mon = vals.find(x => !x.yr), yr = vals.find(x => x.yr);
      if (late) { if (mon) year[k] ??= mon.v; continue; }
      if (yr) year[k] ??= yr.v; if (mon) (hit[k] ||= []).push({ v: mon.v, sg: mon.sg, rank, extra });
    }
  }));
  const pick = k => { const l = hit[k]; if (!l) return null; const r = Math.min(...l.map(x => x.rank)), a = l.filter(x => x.rank === r), b = a.find(x => !x.extra) || a[0]; return { v: b.v, add: a.filter(x => x.extra && x !== b).reduce((s, x) => s + x.v, 0) }; };
  const o = { kind: 'lohn', ym: slipMonth(lines, today) }, add = {};
  for (const k of Object.keys(SLIP)) { const p = pick(k); o[k] = p ? p.v : null; if (p?.add) add[k] = p.add; }
  if (o.gross === null && o.tgross !== null) o.gross = o.tgross;
  if (o.gross === null || (o.net === null && o.out === null) || (o.lst === null && o.rv === null && o.kv === null)) return null;
  const rest = x => x.gross - DUTY.reduce((a, k) => a + (x[k] || 0), 0) - x.net;
  /* Steuer auf Einmalzahlungen steht oft in einer eigenen Zeile. Sie zählt mit, wenn die Gegenprobe damit aufgeht oder ohne sie nicht. */
  if (Object.keys(add).length) { const p = { ...o }; for (const k in add) p[k] += add[k]; if (o.net === null || Math.abs(rest(p)) < Math.abs(rest(o))) Object.assign(o, p); }
  if (o.net === null) o.net = o.gross - DUTY.reduce((a, k) => a + (o[k] || 0), 0);
  if (o.out === null) o.out = o.net;
  o.diff = rest(o); o.year = year.gross || year.tgross ? year : null;
  if (o.year && !(o.year.tgross ?? o.year.gross >= (o.tgross ?? o.gross) - 1)) o.year = null;
  /* Zeilen für Sonderzahlungen und Zuschüsse. Abzüge und Sachbezüge sind kein Geld aufs Konto. */
  o.extra = [];
  lines.forEach(l => {
    if (heads.some(h => h.p === l.p && h.alone && l.y > h.y + 1 && !/brutto-?bezüge/i.test(l.t))) return;
    const f = PAYK.find(([, re]) => re.test(l.t)); if (!f || /sachbezug|geldwert|gwv|einbehalt|anspruch|resturlaub|abzug|tage\b|summe|brutto/i.test(l.t)) return;
    const lab = l.t.search(f[1]), m = moneys(l).filter(x => x.i > lab && !isYear(l, x)).at(-1); if (!m || m.sg < 0 || m.v > (o.gross + o.out)) return;
    const flat = /pausch/i.test(l.t), free = /steuerfrei|st(euer)?\.?-?fr(ei|\.)|§\s?3|\bfrei\b/i.test(l.t) || /(?<=\s)F(?=\s)/.test(l.t.slice(lab)), pau = flat || /(?<=\s)P(?=\s)/.test(l.t.slice(lab)), way = ['ticket', 'fahrt'].includes(f[0]);
    const tax = way ? (/25\s?%|25,00\s?%/.test(l.t) ? 'frei' : free || pau ? 'weg' : /J\s+J/.test(l.t.slice(lab)) ? 'lohn' : 'weg') : free ? 'frei' : 'lohn', name = l.t.slice(lab).split(/\s{2,}/)[0].replace(/\s*[\d.,]+\s*(€|EUR)?\s*$/, '').trim();
    if (!o.extra.some(x => x.k === f[0] && x.v === m.v)) o.extra.push({ k: f[0], tax, v: m.v, name: name.length > 3 ? name.slice(0, 60) : BONUS[f[0]].name });
  });
  return o;
}

/* ---- Lohnsteuerbescheinigung: Zeilen mit festen Nummern ---- */
function readCert(pages, today) {
  const lines = pages.flatMap((p, n) => toLines(p).map(l => ({ ...l, p: n }))), txt = lines.map(l => l.t).join('\n'); if (!/lohnsteuerbescheinigung/i.test(txt) || !/bruttoarbeitslohn/i.test(txt)) return null;
  const y = +(txt.match(/lohnsteuerbescheinigung\s+(?:für\s+)?(?:das\s+kalenderjahr\s+)?(20\d\d)/i)?.[1] || txt.match(/kalenderjahr\s+(20\d\d)/i)?.[1] || txt.match(/für\s+(20\d\d)/i)?.[1] || 0), val = {}; let n = 0, s = '';
  for (const l of lines) {
    for (const m of l.t.matchAll(/(?:^|\s{2}|^\s*)(\d{1,2})\.\s?(?=[A-ZÄÖÜa(])/g)) if (+m[1] >= 1 && +m[1] <= 34) { n = +m[1]; s = ''; }
    const sub = l.t.match(/(?:^|\s)([ab])\)\s/); if (sub) s = sub[1];
    const v = l.t.match(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?:,|\s+)(\d{2})\s*(?:€|EUR)?\s*$/); if (v && n) { const k = n + s; val[k] ??= +v[1].replace(/\./g, '') * 100 + +v[2]; }
  }
  if (!val[3] || !y || y > +today.slice(0, 4)) return null;
  return { kind: 'bescheinigung', y, gross: val[3], lst: val[4] || 0, soli: val[5] || 0, kist: (val[6] || 0) + (val[7] || 0), subst: val[15] || null, way: (val[17] || 0) + (val[18] || 0) || null, rv: val['23a'] ?? val[23] ?? null, kv: val[25] ?? null, pv: val[26] ?? null, av: val[27] ?? null };
}

/* ---- Was für eine Datei ist das? ---- */
/* Mehrere Monate in einer PDF-Datei werden einzeln gelesen. */
function readPages(pages, today) {
  const cert = readCert(pages, today); if (cert) return [cert];
  const txt = pages.flat().map(i => i.s).join(' '), bank = /kontoauszug|kontostand|buchungstag|umsatzanzeige|(alter|neuer) saldo|verbuchungsdatum|kontoübersicht/i.test(txt), pay = /lohnsteuer|steuer-?\s?brutto|gesamt-?\s?brutto|entgeltabrechnung|gehaltsabrechnung|lohnabrechnung|brutto-?bezüge|entgeltnachweis/i.test(txt) && /netto|auszahlung/i.test(txt);
  const slips = () => {
    const by = []; for (const p of pages) { const ym = slipMonth(toLines(p), today), one = pages.length > 1 ? readSlip([p], today) : null; if (one?.ym && !by.some(b => b.ym === one.ym)) by.push({ ym: one.ym, l: [p], s: one }); else if (by.length && (!ym || ym === by.at(-1).ym)) by.at(-1).l.push(p); }
    if (by.length > 1) return by.map(b => b.s); const s = readSlip(pages, today); return s ? [s] : by.map(b => b.s);
  };
  const st = () => { const o = readStatement(pages, today); return o ? [o] : []; };
  /* Wertpapierabrechnung: jede Seite mit eigenem Papier einzeln, sonst alles zusammen. */
  const isTrade = !pay && /wertpapier|isin|\bwkn\b|dividende|vorabpauschale/i.test(txt) && !(bank && /buchungstag|(alter|neuer) (saldo|kontostand)/i.test(txt)), trades = () => { const one = pages.length > 1 ? pages.map(p => readTrade([p], today)).filter(Boolean) : []; if (one.length > 1) return one; const t = readTrade(pages, today); return t ? [t] : one; };
  for (const f of isTrade ? [trades, st, slips] : pay && !(bank && /buchungstag|alter (saldo|kontostand)/i.test(txt)) ? [slips, st] : [st, slips]) { const r = f(); if (r.length) return r; }
  const bon = readBon(pages, today); return bon ? [bon] : [];
}

/* ---- Verbuchen ---- */
const salaryRec = state => state.rec.find(r => r.cat === 'gehalt' && r.freq === 'm1' && !r.until);
/* Was auf dem Konto ankommt, aufgeteilt in Gehalt, Sonderzahlungen und Zuschüsse. */
function slipPlan(state, s, today) {
  const rec = salaryRec(state), from = addDays(`${s.ym}-01`, 9), to = addDays(`${shiftMonth(s.ym, 1)}-01`, 14), old = state.pays[shiftMonth(s.ym, -1)];
  const pays = state.tx.filter(t => t.cat === 'gehalt' && !t.bonus && t.date >= from && t.date <= to), way = s.extra.filter(x => x.tax !== 'lohn' && x.v < s.out), lohn = s.extra.filter(x => x.tax === 'lohn'), rest = s.out - sumOf(way, x => x.v), gl = sumOf(lohn, x => x.v);
  /* Netto der Sonderzahlung: was über dem normalen Gehalt liegt. Ist das nicht bekannt, zählt der Anteil am Brutto. */
  const reg = old && !old.one ? old.out - (old.way || 0) : rec?.amount || pays[0]?.amount || 0, over = rest - reg, cut = !gl ? 0 : reg && over > 0 && over <= gl ? over : Math.round(rest * Math.min(.9, gl / s.gross)); let left = cut;
  const parts = lohn.map((x, i) => { const v = i === lohn.length - 1 ? left : Math.round(cut * x.v / gl); left -= v; return { ...x, amount: v, gross: x.v }; }).concat(way.map(x => ({ ...x, amount: x.v }))).filter(x => x.amount > 0);
  const base = s.out - sumOf(parts, x => x.amount), day = rec?.day || +pays[0]?.date.slice(8) || 0;
  const near = pays.sort((a, b) => Math.abs(a.amount - base) - Math.abs(b.amount - base))[0], tx = near && Math.abs(near.amount - base) < .5 * base ? near : null;
  /* Ohne Buchung: der gewohnte Tag, sonst der letzte Werktag des Monats. */
  let date = tx?.date; if (!date) { date = day ? onDay(day < 15 ? shiftMonth(s.ym, 1) : s.ym, day) : onDay(s.ym, 31); if (!day) while ([0, 6].includes(toDate(date).getDay())) date = addDays(date, -1); }
  return { tx, date, base, parts, rec, later: date > today };
}
const sumOf = (l, f) => l.reduce((a, x) => a + f(x), 0);
function applySlip(state, s, o, today, now = Date.now()) {
  const p = slipPlan(state, s, today), keep = {}; for (const k of ['gross', 'tgross', ...DUTY, 'net', 'out']) if (s[k] != null) keep[k] = s[k];
  const y = s.year && Object.fromEntries(Object.entries(s.year).filter(([k]) => k === 'gross' || k === 'tgross' || DUTY.includes(k)));
  state.pays[s.ym] = { ...keep, one: sumOf(s.extra.filter(x => x.tax === 'lohn'), x => x.v), way: sumOf(s.extra.filter(x => x.tax === 'weg'), x => x.v), ...(y ? { year: y } : {}) };
  if (o.book) {
    const date = o.date || p.date, had = state.tx.filter(t => t.bonus && t.slip === s.ym); state.tx = state.tx.filter(t => !had.includes(t));
    if (p.tx) { p.tx.amount = p.base; p.tx.slip = s.ym; } else {
      const r = p.rec && p.rec.next > today && Math.abs(daysBetween(p.rec.next, date)) <= 6 ? p.rec : null;
      state.tx.push({ id: uid(), date, amount: p.base, note: r?.name || 'Gehalt', cat: 'gehalt', c: now, slip: s.ym, ...(r ? { rid: r.id, auto: true } : {}) }); if (r) r.next = advance(r.next, r.freq, r.day);
    }
    for (const x of p.parts) {
      const at = p.tx?.date || date, pool = BONUS[x.k].back ? claimPool(state, x.k, at) : null, fit = pool?.items.length ? claimFit(pool, x.amount) : [], b = { k: x.k, tax: x.tax, ...(x.gross ? { gross: x.gross } : {}), ...(fit.length ? { refs: fit.map(t => t.id), from: fit[0].date.slice(0, 7), to: fit.at(-1).date.slice(0, 7) } : {}) };
      state.tx.push({ id: uid(), date: at, amount: x.amount, note: x.name, cat: x.tax === 'lohn' ? 'gehalt' : 'einnahme', c: now, slip: s.ym, bonus: b });
    }
  }
  if (o.rec && p.rec) p.rec.amount = p.base;
  return p;
}
/* Jahreslohn aus den eingelesenen Abrechnungen. Fehlende Monate zählen wie der letzte normale Monat. */
function slipYear(state, year) {
  const l = Object.entries(state.pays || {}).filter(([k]) => k.slice(0, 4) === String(year)).sort((a, b) => a[0] < b[0] ? -1 : 1); if (!l.length) return null;
  const v = (x, k) => k === 'gross' ? x.tgross ?? x.gross : x[k] ?? null, [lastYm, last] = l.at(-1), full = last.year && (last.year.tgross ?? last.year.gross) ? last.year : null, m = +lastYm.slice(5), set = state.tax.years[year]?.pay, n = set?.month && set.n ? set.n : 12;
  const reg = l.map(x => x[1]).findLast(x => !x.one) || null, open = full ? 12 - m : Math.max(0, n - l.length), out = { months: l.length, open, last: lastYm, all: !!full, list: l.map(x => x[0]) };
  for (const k of ['gross', ...DUTY]) {
    const known = full && v(full, k) !== null ? v(full, k) : l.every(([, x]) => v(x, k) !== null) ? sumOf(l, ([, x]) => v(x, k)) * (full ? m / l.length : 1) : null;
    let r = reg ? v(reg, k) : null; if (!reg && v(last, k) !== null) r = Math.round(v(last, k) * (1 - last.one / last.gross));
    out[k] = known === null ? null : Math.round(known + open * (r || 0));
  }
  return out;
}
const checkPays = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => /^20\d\d-\d\d$/.test(k) && v && Number.isSafeInteger(v.gross) && Object.entries(v).every(([n, x]) => n === 'year' ? x && Object.values(x).every(Number.isSafeInteger) : Number.isSafeInteger(x))));
if (typeof module !== 'undefined') { module.exports = { readSlip, readCert, readPages, slipPlan, applySlip, slipYear, checkPays, slipMonth, DUTY, LONGMON }; Object.assign(globalThis, module.exports); }
