/* Kontoauszüge lesen, als CSV oder als Text mit Positionen (aus PDF oder Texterkennung). Ohne Oberfläche.
   Statt fester Vorlagen je Bank sucht der Leser Datum, Betragsspalte und Vorzeichen und prüft das Ergebnis am Kontostand.
   Ein Textstück ist { s, x, x2, y, h }, y wächst nach unten. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'), require('./sonder.js'));

/* ---- Zeilen aus Textstücken ---- */
/* t ist die Zeile als Text, große Lücken stehen als zwei Leerzeichen. xs und xe sagen je Zeichen, wo es auf der Seite steht. */
function toLines(items) {
  const it = items.filter(i => i.s.trim()).map(i => ({ ...i, h: i.h || 9 })).sort((a, b) => a.y - b.y || a.x - b.x), rows = [];
  for (const i of it) { const r = rows.findLast(r => Math.abs(r.y - i.y) <= Math.max(2, .4 * Math.min(r.h, i.h))); if (r && i.y - r.y < 20) r.l.push(i); else rows.push({ y: i.y, h: i.h, l: [i] }); }
  return rows.map(r => {
    r.l.sort((a, b) => a.x - b.x); let t = '', end = null; const xs = [], xe = [], put = (c, a, b) => { t += c; xs.push(a); xe.push(b); };
    for (const i of r.l) {
      if (r.l.some(o => o !== i && o.s === i.s && Math.abs(o.x - i.x) < 1.5 && r.l.indexOf(o) < r.l.indexOf(i))) continue;
      const s = i.s.replace(/\s+/g, ' '), w = (i.x2 - i.x) / s.length, h = Math.min(i.h, r.h);
      if (end !== null) { const g = i.x - end; if (g > .22 * h && !t.endsWith(' ')) put(' ', end, i.x); if (g > 1.1 * h) put(' ', end, i.x); }
      [...s].join('').split('').forEach((c, k) => { if (c === ' ' && t.endsWith(' ')) return; put(c, i.x + k * w, i.x + (k + 1) * w); });
      end = i.x2;
    }
    return { y: r.y, h: r.h, t, xs, xe };
  }).sort((a, b) => a.y - b.y);
}
/* Neigung der Zeilen auf einem Foto. Sie darf sich von oben nach unten ändern, etwa wenn schräg fotografiert wurde. */
function tiltOf(l) {
  let k = 0, b = 0; if (!l.length) return { k, b, y: 0 }; const mid = [...l].sort((p, q) => p.k - q.k)[l.length >> 1].k, y = l.reduce((a, r) => a + r.y, 0) / l.length; let u = l.filter(r => Math.abs(r.k - mid) < .02);
  for (let n = 0; n < 3 && u.length > 2; n++) {
    const W = u.reduce((a, r) => a + r.w, 0), my = u.reduce((a, r) => a + r.w * r.y, 0) / W, mk = u.reduce((a, r) => a + r.w * r.k, 0) / W, v = u.reduce((a, r) => a + r.w * (r.y - my) ** 2, 0);
    b = u.length > 7 && v ? u.reduce((a, r) => a + r.w * (r.y - my) * (r.k - mk), 0) / v : 0; k = mk + b * (y - my); const e = u.map(r => Math.abs(r.k - k - b * (r.y - y))), t = Math.max(.002, 2.5 * [...e].sort((p, q) => p - q)[e.length >> 1]); u = u.filter((r, i) => e[i] <= t);
  }
  return u.length > 2 ? { k, b, y } : { k: mid, b: 0, y };
}
const straighten = (items, f) => { const m = items.reduce((a, i) => a + i.x, 0) / (items.length || 1); return items.map(i => ({ ...i, y: i.y - (f.k + f.b * (i.y - f.y)) * (i.x - m) })).sort((a, b) => Math.abs(a.y - b.y) < .4 * Math.min(a.h, b.h) ? a.x - b.x : a.y - b.y); };
/* Typische Lesefehler bei Fotos: Lücken in Beträgen und Daten, O statt 0, l statt 1. */
function ocrFix(items) {
  const out = []; for (const i of items) {
    let s = i.s.replace(/ıi|iı/g, 'i').replace(/ı/g, 'i').replace(/[—–−]/g, '-').replace(/[|“”„"‚‘’`~_]+/g, ''); if (/\d/.test(s) && /^[\dOoIl.,+\-€SH]+$/.test(s)) s = s.replace(/[Oo]/g, '0').replace(/[Il]/g, '1'); s = s.replace(/^(\d{1,3}(?:[.,]\d{3})*)[.](\d{2})([-+SH]?)$/, (m, a, b, c) => /^\d{1,2}$/.test(a) && +b <= 12 && +a <= 31 && b[0] !== '0' ? m : a + ',' + b + c); s = s.replace(/^(\d{2})[.,](\d{2}),$/, (m, d, n) => +d <= 31 && +n <= 12 && +n ? `${d}.${n}.` : m); if (!s.trim()) continue;
    const p = out.at(-1), g = p ? i.x - p.x2 : 1e9;
    if (p && Math.abs(p.y - i.y) < .5 * i.h && g < .9 * i.h && ((/^[-+]?[\d.]+,$/.test(p.s) && /^\d{2}[-+]?$/.test(s)) || (/^[-+]?\d[\d.]*$/.test(p.s) && /^,\d{2}[-+]?$/.test(s)) || (/^\d{1,2}\.$/.test(p.s) && /^\d{1,2}\.(\d{2,4})?$/.test(s)) || (/^\d{1,2}\.\d{1,2}\.$/.test(p.s) && /^20\d\d$/.test(s)) || (/^[-+]?\d{1,3}\.$/.test(p.s) && /^\d{3},\d{2}[-+]?$/.test(s)))) { p.s += s; p.x2 = i.x2; continue; }
    out.push({ ...i, s });
  }
  /* Auszüge mit S und H hinter dem Betrag: Das S sieht oft aus wie eine 5. */
  if (out.filter((i, k) => /^[SH]$/.test(i.s) && /,\d\d$/.test(out[k - 1]?.s)).length + out.filter(i => /,\d\d[SH]$/.test(i.s)).length > 1) out.forEach((i, k) => { if (i.s === '5' && /,\d\d$/.test(out[k - 1]?.s) && i.x - out[k - 1].x2 < 2 * i.h) i.s = 'S'; else i.s = i.s.replace(/^([\d.]+,\d\d)5$/, '$1S'); });
  return out;
}
const at = (l, i, j) => ({ i, j, x: l.xs[i], x2: l.xe[j - 1] });

/* ---- Beträge und Daten in einer Zeile ---- */
const SIGN = { '+': 1, H: 1, HABEN: 1, '-': -1, S: -1, SOLL: -1 };
const MONEY = /(?<![\d.,])([+\-−–]\s?)?(?:(?:€|EUR)\s?)?([+\-−–])?(\d{1,3}(?:[.’' ]\d{3})+|\d+),(\d{2})(?![\d,]|\.\d)(?:\s?(?:€|EUR(?:O)?\b))?(?:\s{0,2}(?:([+\-−–])(?!\s?[\d€])|(S|H|Soll|Haben)(?![\wÄÖÜäöüß./-])))?/gi;
/* Punkt als Komma nur, wenn das ganze Dokument so schreibt. */
const MONEYEN = /(?<![\d.,])([+\-−–]\s?)?(?:(?:€|EUR)\s?)?([+\-−–])?(\d{1,3}(?:,\d{3})+|\d+)\.(\d{2})(?![\d.])(?:\s?(?:€|EUR(?:O)?\b))?(?:\s{0,2}(?:([+\-−–])(?!\s?[\d€])|(S|H|Soll|Haben)(?![\wÄÖÜäöüß./-])))?/gi;
function moneys(l, en) {
  return [...l.t.matchAll(en ? MONEYEN : MONEY)].map(m => {
    const v = +m[3].replace(/\D/g, '') * 100 + +m[4], s = m[5] || m[6] || m[2] || m[1], num = m.index + m[0].indexOf(m[3]), dig = num + m[3].length + 3;
    return { v, sg: s ? SIGN[s.trim().replace(/[−–]/, '-').toUpperCase()] : 0, i: m.index, j: m.index + m[0].length, x: l.xs[num], x2: l.xe[dig - 1] };
  });
}
const MON = { jan: 1, feb: 2, mär: 3, mar: 3, mrz: 3, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dez: 12, dec: 12 };
const MONRE = 'jan|feb|mär|mar|mrz|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec';
const DATES = [[/(?<![\d.,])(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}|\d{2})(?![\d.,]))?(?!\d)/g, 1, 2, 3], [/(?<![\d.,])(\d{2})\.(\d{2})(?![\d.,])/g, 1, 2, 9], [/(?<![\d.,-])(\d{4})-(\d{2})-(\d{2})(?!\d)/g, 3, 2, 1], [/(?<![\d/])(\d{2})\/(\d{2})\/(\d{4})(?!\d)/g, 1, 2, 3], [new RegExp(`(?<![\\d.,])(\\d{1,2})\\.?\\s?(${MONRE})[a-zä]*\\.?(?:,?\\s(\\d{4})(?!\\d))?`, 'gi'), 1, 2, 3]];
function dates(l) {
  const out = [];
  for (const [re, d, m, y] of DATES) for (const x of l.t.matchAll(re)) {
    const o = { d: +x[d], m: MON[x[m].toLowerCase()] || +x[m], y: x[y] ? +(x[y].length === 2 ? '20' + x[y] : x[y]) : null, ...at(l, x.index, x.index + x[0].length) };
    if (o.d >= 1 && o.d <= 31 && o.m >= 1 && o.m <= 12 && (!o.y || (o.y > 1999 && o.y < 2100)) && !out.some(p => o.i < p.j && p.i < o.j)) out.push(o);
  }
  return out.sort((a, b) => a.i - b.i);
}
const full = d => { const s = `${d.y}-${pad(d.m)}-${pad(d.d)}`; return d.y && validIso(s) ? s : null; };
/* Fehlt das Jahr, gilt das jüngste, mit dem die Buchung nicht nach dem Auszug liegt. */
const near = (d, ref) => { if (d.y) return full(d); const y = +ref.slice(0, 4); for (const k of [y + 1, y, y - 1]) { const s = full({ ...d, y: k }); if (s && s <= addDays(ref, 10)) return s; } return null; };

/* ---- Kontoauszug aus Zeilen ---- */
const COLS = [['neg', /soll\b|ausgang|ausgänge|lasten|belastung|abbuchung|auszahlung|ausgaben|debit|paid out/i], ['pos', /haben\b|eingang|eingänge|gunsten|gutschrift|einzahlung|einnahmen|credit|paid in/i], ['saldo', /saldo|kontostand|guthaben|balance/i], ['amt', /betrag|umsatz|amount/i]];
const HEADD = /datum|\bbuchung|bu-?tag|valuta|\bwert\b|wertstellung|\bdate\b/i;
const OPEN = /(alter|anfangs|vorheriger|letzter|start)[\s-]*(konto)?(saldo|stand)|(saldo|konto)[\s-]?vortrag|opening balance/i, CLOSE = /(neuer|end|schluss|abschluss|aktueller)[\s-]*(konto)?(saldo|stand)|closing balance/i, STAND = /(kontostand|saldo)\s*(am|vom|per|zum)\b/i;
const NOBOOK = /übertrag (auf|von|aus)|zwischensumme|^\s*(summe|gesamt)|summe (der|aller|soll|haben)|(gesamt|umsatz)summe|verfügbare|dispo(sition|kredit)|kreditlinie|überziehung|eingeräumt|zinssatz|rechnungsabschluss.*hinweis/i;
const med = l => [...l].sort((a, b) => a - b)[l.length >> 1];
/* Rechte Kanten der Beträge zu Spalten bündeln. */
function columns(l) { const c = []; for (const m of [...l].sort((a, b) => a.x2 - b.x2)) { const k = c.at(-1); if (k && m.x2 - k.x2 <= 9) { k.n++; k.x2 = Math.max(k.x2, m.x2); k.l.push(m.x2); } else c.push({ x2: m.x2, n: 1, l: [m.x2] }); } return c; }
function heading(lines, i) {
  const l = lines[i], next = lines[i + 1], two = next && next.y - l.y < 2.4 * l.h && next.p === l.p && !dates(next).length ? next : null, all = two ? [l, two] : [l];
  if (!HEADD.test(all.map(x => x.t).join(' ')) || all.some(x => moneys(x).length || dates(x).length) || l.t.length > 160) return null;
  const cols = []; for (const x of all) for (const m of x.t.matchAll(/\S+(?: \S+)*/g)) for (const part of m[0].split(/(?<=EUR|€|\))\s(?=[A-ZÄÖÜ])/)) { const from = m.index + m[0].indexOf(part), k = COLS.find(([, re]) => re.test(part)); if (k) cols.push({ k: k[0], ...at(x, from, from + part.length) }); }
  return cols.length ? { cols, two: !!two } : null;
}
function readStatement(pages, today) {
  const lines = pages.flatMap((p, n) => toLines(p).map(l => ({ ...l, p: n }))), en = !lines.some(l => moneys(l).length), money = l => moneys(l, en);
  const out = { kind: 'konto', rows: [], start: null, end: null, from: null, to: null };
  /* Zeitraum und Kontostände. */
  const range = lines.map(l => l.t.match(/(\d{2}\.\d{2}\.\d{4})\s*(?:bis|-|–|—)\s*(?:zum\s*)?(\d{2}\.\d{2}\.\d{4})/)).find(Boolean), all = lines.flatMap(l => dates(l).map(full)).filter(d => d && d <= addDays(today, 5)), de = s => s.split('.').reverse().join('-');
  const bal = [];
  lines.forEach((l, i) => {
    const k = OPEN.test(l.t) ? 'a' : CLOSE.test(l.t) ? 'z' : STAND.test(l.t) ? '?' : null; if (!k || NOBOOK.test(l.t)) return;
    const lab = l.t.search(k === 'a' ? OPEN : k === 'z' ? CLOSE : STAND), on = money(l).filter(m => m.i > lab), below = lines[i + 1] && lines[i + 1].p === l.p && lines[i + 1].y - l.y < 2.6 * l.h && !dates(lines[i + 1]).length ? money(lines[i + 1]) : [], x = l.xs[lab], m = on.at(k === '?' ? -1 : 0) || below.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (on.length > 1 && (OPEN.test(l.t) && CLOSE.test(l.t))) { bal.push({ k: 'a', v: (on[0].sg || 1) * on[0].v, l }, { k: 'z', v: (on.at(-1).sg || 1) * on.at(-1).v, l }); return; }
    if (m) bal.push({ k, v: (m.sg || 1) * m.v, d: dates(l).map(full).find(Boolean), l });
  });
  const q = bal.filter(b => b.k === '?').sort((a, b) => (a.d || '') < (b.d || '') ? -1 : 1), a = bal.find(b => b.k === 'a') || (q.length > 1 ? q[0] : null), z = bal.findLast(b => b.k === 'z') || (q.length && q.at(-1) !== a ? q.at(-1) : null);
  out.start = a?.v ?? null; out.end = z?.v ?? null;
  out.from = range ? de(range[1]) : null; out.to = range ? de(range[2]) : z?.d || null;
  const ref = [out.to, all.sort().at(-1), today].find(d => d && d <= addDays(today, 5)) || today, skip = new Set(bal.map(b => b.l));
  /* Erst die Spalte der Beträge finden: Zeilen mit Datum vorn oder direkt vor dem Betrag. */
  const lead = l => { const d = dates(l)[0]; return d && !l.t.slice(0, d.i).trim() ? d : null; };
  const usable = l => !skip.has(l) && !NOBOOK.test(l.t), tail = (l, m) => { const d = dates(l).filter(d => d.j <= m.i).at(-1); return d && !/[a-zäöü]/i.test(l.t.slice(d.j, m.i).replace(/EUR/g, '')) ? d : null; };
  /* Manche Auszüge setzen das Datum eine halbe Zeile höher als den Betrag. */
  const above = (l, k) => { const o = lines[k - 1]; return o && o.p === l.p && l.y - o.y < 1.7 * l.h && lead(o) && !money(o).length && !dates(l).length; };
  const cand = lines.flatMap((l, k) => { if (!usable(l)) return []; const ms = money(l); return ms.length && (lead(l) || tail(l, ms[0]) || above(l, k)) ? [ms] : []; });
  if (!cand.length) return null;
  const cols = columns(cand.flat()), far = Math.max(...cols.map(c => c.x2)), good = cols.filter(c => c.n >= 2 || c.x2 > far - 130), inCol = m => good.some(c => m.x2 <= c.x2 + 3 && m.x2 >= Math.min(...c.l) - 3);
  let head = null, cur = null, pend = null, last = null, buch = null;
  const push = (l, d, ms, text, first) => {
    const h = head?.cols.filter(c => c.k !== 'x') || [], kind = m => h.length ? h.reduce((b, c) => { const v = Math.min(Math.abs(c.x2 - m.x2), Math.abs((c.x + c.x2) / 2 - (m.x + m.x2) / 2), Math.abs(c.x - m.x)); return !b || v < b.v ? { k: c.k, v } : b; }, null).k : null;
    let list = ms.map(m => ({ ...m, k: kind(m) })), sal = list.filter(m => m.k === 'saldo').at(-1), rest = list.filter(m => m !== sal);
    if (!rest.length) { rest = [sal]; sal = null; }
    /* Ohne Überschrift ist bei zwei Beträgen der letzte der Kontostand. */
    if (!sal && rest.length > 1 && !h.some(c => c.k === 'saldo') && !h.some(c => c.k === 'neg')) sal = rest.pop();
    const m = rest.at(-1); if (!m?.v) return null;
    const sg = m.sg || (m.k === 'neg' ? -1 : m.k === 'pos' ? 1 : 0);
    const r = { date: near(d, ref), v: m.v, sg, sure: !!sg, sal: sal ? (sal.sg || 1) * sal.v : null, l: [text.trim()].filter(Boolean), y: l.y, p: l.p, h: l.h, x: first };
    if (!r.date) return null; out.rows.push(r); return r;
  };
  const strip = (l, cut) => { let t = l.t; for (const c of [...cut].sort((a, b) => b.i - a.i)) t = t.slice(0, c.i) + ' ' + t.slice(c.j); return t.replace(/\s+/g, ' ').trim(); };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], h = heading(lines, i); if (h) { if (h.cols.some(c => c.k !== 'saldo') || h.cols.length > 1) { head = h; cur = pend = null; if (h.two) i++; } continue; }
    if (!usable(l)) { cur = pend = null; continue; }
    const b = l.t.match(/^\s*Buchungsdatum:?\s*(\d{2}\.\d{2}\.\d{4})/i); if (b) { buch = b[1]; cur = null; continue; }
    const ms = money(l).filter(inCol), d0 = lead(l), ds = dates(l);
    if (ms.length && (d0 || tail(l, ms[0]))) {
      const lefts = d0 ? ds.filter((d, k) => k === 0 || (k === 1 && !l.t.slice(ds[0].j, d.i).trim())) : [], cutD = d0 ? [...lefts, ...ds.filter(d => d.j <= ms[0].i && !lefts.includes(d) && !/\S/.test(l.t.slice(d.j, ms[0].i)))] : ds.filter(d => !/[a-zäöü]/i.test(l.t.slice(d.j, ms[0].i)) && d.j <= ms[0].i);
      const d = d0 || cutD[0], text = strip(l, [...cutD, ...ms]); cur = push(l, d, ms, text, l.xs[l.t.search(/\S/)]) || cur; if (cur) last = l; pend = null; continue;
    }
    if (pend && ms.length && !ds.length && l.y - pend.l.y < 1.7 * l.h && l.p === pend.l.p) { cur = push(l, pend.d, ms, [pend.text, strip(l, ms)].join(' '), l.xs[0]) || cur; last = l; pend = null; continue; }
    if (d0) pend = { l, d: d0, text: strip(l, ds.slice(0, 1)) };
    /* Folgezeilen gehören zur Buchung, solange sie direkt darunter stehen. */
    if (cur && l.p === last.p && l.y - last.y < 2.6 * Math.max(l.h, cur.h) && cur.l.length < 16) {
      const t = strip(l, ds.filter((d, k) => !l.t.slice(0, d.i).replace(/[\d.\s]/g, '') && k < 2)).replace(/^(20\d\d\s+){1,2}(?=\S)|^(20\d\d\s*){1,2}$/, ''); if (t) cur.l.push(t); last = l;
    } else if (!pend) cur = null;
  }
  if (!out.rows.length) return null;
  /* Vorzeichen: erst Zeichen und Spalte, dann der laufende Kontostand, dann der Text. */
  const signed = out.rows.some(r => r.sure && r.sg < 0);
  /* Der laufende Kontostand beweist das Vorzeichen. Neueste zuerst oder zuletzt: Es gilt die Richtung, die öfter aufgeht, sonst die der Daten. */
  const order = [i => i ? out.rows[i - 1].sal : out.start, i => i + 1 < out.rows.length ? out.rows[i + 1].sal : out.start]; if (out.rows[0].date > out.rows.at(-1).date) order.reverse();
  const prev = order.map(f => out.rows.map((r, i) => { const o = f(i); return r.sal === null || o == null || Math.abs(r.sal - o) !== r.v ? 0 : Math.sign(r.sal - o); })).sort((a, b) => b.filter(Boolean).length - a.filter(Boolean).length)[0];
  out.rows.forEach((r, i) => { if (prev[i]) { r.sg = prev[i]; r.sure = true; } else if (!r.sure) r.sg = signed || PLUS.test(r.l.join(' ')) ? 1 : -1; });
  return finish(out, today);
}
const PLUS = /gutschrift|eingang|gehalt|lohn\b|bezüge|rückerstattung|erstattung|zinsertrag|einzahlung/i;
/* Gemeinsamer Schluss für PDF und CSV: Summe prüfen, Namen und Zeitraum bestimmen. */
function finish(o, today) {
  const sum = () => o.rows.reduce((a, r) => a + r.sg * r.v, 0), l = o.rows.map(r => r.date).sort();
  /* Fehlt Anfang oder Ende, hilft die Spalte mit dem laufenden Stand. */
  const newest = o.rows[0].date > o.rows.at(-1).date, first = newest ? o.rows.at(-1) : o.rows[0], end = newest ? o.rows[0] : o.rows.at(-1);
  if (o.start === null && first.sal != null) o.start = first.sal - first.sg * first.v;
  if (o.end === null && end.sal != null) o.end = end.sal;
  if (o.start !== null && o.end !== null) {
    let d = o.end - o.start - sum(); const w = o.rows.filter(r => !r.sure && Math.abs(d) === 2 * r.v && Math.sign(d) !== r.sg);
    if (d && w.length === 1) { w[0].sg *= -1; d = 0; }
    o.diff = d;
  } else o.diff = null;
  o.from ||= l[0]; o.to ||= l.at(-1); if (o.to > today) o.to = today;
  o.rows = o.rows.map(r => ({ date: r.date, amount: r.sg * r.v, ...whoOf(r.who, r.l, r.sg) }));
  return o;
}

/* ---- Wer war das? ---- */
/* Bekannte Namen, so wie man sie selbst schreiben würde. */
const BRANDS = 'REWE,EDEKA,ALDI,Lidl,PENNY,Kaufland,Norma,tegut,Alnatura,denns=denns|denn.s,dm=dm|dm.?drogerie,Rossmann,Müller=müller,Netto=netto|netto marken.?discount,IKEA,Amazon=amazon|amzn|amz,Zalando,eBay,Vinted,H&M=h ?& ?m|h\\+m,Zara,MediaMarkt=media ?markt,Saturn,OTTO=otto,Decathlon,Action,TEDi,OBI,Bauhaus,Hornbach,toom=toom,Thalia,Spotify,Netflix,Disney+=disney ?\\+|disney ?plus,DAZN,YouTube=youtube,Apple=apple(?! pay)|itunes,Google=google(?! pay),Audible,OpenAI=openai|chatgpt,Claude=claude|anthropic,Adobe,Microsoft,Steam=steam|steamgames|valve,Nintendo,PlayStation=playstation|sony interactive,Telekom=telekom,Vodafone,o2=o2|telefonica,1&1=1 ?& ?1|1und1,congstar,Aral,Shell,Esso,JET=jet,Total=total ?energies,Deutsche Bahn=db vertrieb|deutsche bahn|db fernverkehr|db bahn|bahn\\.de,Uber=uber(?! ?eats),Uber Eats=uber ?eats,Bolt=bolt,FlixBus=flix ?bus|flix ?mobility,SSB=ssb,VVS=vvs,BVG=bvg,HVV=hvv|hochbahn,MVG=mvg,Lufthansa,Ryanair,Eurowings,Airbnb,Booking.com=booking\\.com|booking com,McDonald\'s=mc ?donald.?s?,Burger King=burger ?king,Subway,Starbucks,KFC,Lieferando,Wolt,Uber,Mensa=mensa|studierendenwerk|studentenwerk,ADAC,HUK-Coburg=huk,Allianz,ERGO,AXA,CosmosDirekt,Techniker Krankenkasse=techniker krankenkasse,AOK,BARMER,McFIT=mc ?fit,FitX=fitx,Rundfunkbeitrag=rundfunk|ard zdf|beitragsservice,EnBW=enbw,Vattenfall,E.ON=e\\.on|eon,Stadtwerke,Eventim,Flink,Klarna,PayPal=paypal,Trade Republic=trade republic,Scalable Capital=scalable,Finanzamt'.split(',').map(b => { const [n, r] = b.split('='); return [n, new RegExp(`(^|[^a-zäöüß0-9])(${r || n.toLowerCase().replace(/[.+]/g, '\\$&')})(?![a-zäöüß])`, 'i')]; });
const TYPE = /^[\s:,;./*-]*(sepa[- ]?|online[- ]?|echtzeit[- ]?|inlands?[- ]?|auslands?[- ]?|euro[- ]?|internet[- ]?)*(basis|firmen|erst|folge|einmal|dauer|debit|giro)?[- ]?(lastschrift(s?einzug)?(\s?\/\s?belastung)?|ls-?einzug|übertrag\s?\/\s?(überweisung|ueberweisung)|termin(ü|ue)berweisung|dauerauftrag\s?\/\s?termin(ü|ue)berweisung|auszahlung gaa|überweisung(s?(gutschrift|auftrag|sgutschr\.?))?|ueberweisung|überweisungsgutschr\.|gutschrift(sanzeige)?|dauerauftrag(s?(gutschrift|belastung|lastschrift))?|karten(zahlung|transaktion|verfügung|umsatz|verf\.?)|kartenzahlung girocard|kauf|einkauf|gehalt\s?\/\s?rente|lohn,?\s?gehalt,?\s?rente|lohn\s?\/\s?gehalt|gehaltszahlung|verwendungszweck|buchungstext|auftraggeber(in)?|empfänger(in)?|zahlungsempfänger(in)?|zahlungseingang|zahlungsausgang|kontoübertrag|visa(?: debit)?|mastercard|maestro|girocard|vpay|debitk\.?|apple pay|google pay|entgelt|abbuchung|wertstellung|bargeldlos|transaktion|überw\.?|lastschr\.?|gutschr\.?|card payment|transfer|von|an|bei|mit|per|für|vom|einzug|sofort)(?![a-zäöüß])/i;
const CUTS = [/(eref|mref|cred|kref|svwz|abwa|abwe|iban|bic|ocmt|ddat|purp)\s*[+:].*/i, /(mandats?-?(ref|nr)|gläubiger-?id|end-to-end|kundenref|kunden-?nr|rechnungs?-?nr|ref(erenz)?-?nr|folge-?nr|karten?-?nr|tan|ref\.|kto\.?\/?iban|kto\b|blz|datum|uhrzeit|terminal|e-?ref|m-?ref|umrechnung|kurs|wertstellung)\b[\s:.].*/i, /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,}.*/, /\/\/.*/, /\b\d{2}\.\d{2}\.(\d{2,4})?.*/, /\b\d{4}-\d{2}-\d{2}.*/, /\b(nr\.?|karte|card)\s*[x*\d].*/i, /\s(sagt\s+(danke|vielen)|dankt|danke\b|ihr einkauf).*/i, /\b(?=\w*\d)(?=[\w-]{8,})[\w-]+.*/, /\s\d{3,}\b.*/, /[*]+.*/, /(?<=\S{3,}\s)(miete|gehalt|lohn|rechnung|rechn|re|beitrag|mitgliedsbeitrag|abschlag|rate|vertrag|kundennummer|erstattung|nebenkosten|zahlung|verwendungszweck)\b.*/i];
function tidy(s) {
  let t = s.replace(/\bpn:?\s?\d+/gi, ' ').replace(/\s+/g, ' ').trim(), n = 0; while (TYPE.test(t) && n++ < 6) { const c = t.replace(TYPE, '').trim(); if (c === t) break; t = c; }
  for (const c of CUTS) { const u = t.replace(c, '').trim(); if (u.length > 1) t = u; }
  t = t.replace(/\s*,?\s*\b(gmbh|mbh|ag|kg|ohg|e\.?\s?v\.?|se|co\.?|ug|inc|ltd|s\.a\.?r\.?l\.?|b\.v\.|europe)\b\.?(?=\s|$|,|&)/gi, ' ').replace(/\s&\s*(?=$|,)/g, '').replace(/^[\s:,;./&+-]+|[\s:,;./&+-]+$/g, '').replace(/\s+/g, ' ');
  if (t.length > 3 && t === t.toUpperCase()) t = t.toLowerCase().replace(/(^|[\s./&-])([a-zäöü])/g, (m, a, b) => a + b.toUpperCase());
  return t.slice(0, 60).trim();
}
const SALARY = /gehalt|\blohn\b|lohn\s?\/|bezüge|entgelt\s?abrechnung|besoldung|ausbildungsvergütung|verdienst/i;
function whoOf(who, list, sg) {
  const raw = [who, ...list].filter(Boolean).join(' '), shop = raw.match(/(?:ihr einkauf bei|einkauf bei)\s+([^,/]+)/i)?.[1] || raw.match(/paypal\s*\*\s*([a-zäöü][\w .&'-]+)/i)?.[1];
  const hit = s => s && BRANDS.find(([, re]) => re.test(s))?.[0], cash = /geldautomat|bargeld(auszahlung|abhebung)|barauszahlung|\bga nr|\batm\b/i.test(raw);
  let note = cash && sg < 0 ? 'Bargeld' : hit(shop) || (shop ? tidy(shop) : '') || (sg > 0 && SALARY.test(raw) && !/lohnsteuer/i.test(raw) ? 'Gehalt' : '');
  if (!note) { const b = hit(who) || (who ? '' : hit(list.slice(0, 3).join(' '))); note = b || ''; }
  if (!note) for (const s of [who, ...list]) { const t = s && tidy(s); if (t && t.length > 1 && /[a-zäöü]{2}/i.test(t) && !/^\W*$/.test(t)) { note = t; break; } }
  return { note: note || (sg > 0 ? 'Zahlungseingang' : 'Ohne Text'), raw: raw.replace(/\s+/g, ' ').trim().slice(0, 300) };
}

/* ---- CSV ---- */
function decode(buf) {
  const b = new Uint8Array(buf); if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}
function cells(text) {
  const head = text.slice(0, 4000), sep = [';', '\t', ',', '|'].map(s => [s, Math.max(...head.split(/\r?\n/).map(l => l.split(s).length))]).sort((a, b) => b[1] - a[1])[0][0], rows = []; let r = [], c = '', q = false;
  for (let i = 0; i < text.length; i++) { const x = text[i]; if (q) { if (x === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c.trim()) { q = true; c = ''; } else if (x === sep) { r.push(c.trim()); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && text[i + 1] === '\n') i++; r.push(c.trim()); rows.push(r); r = []; c = ''; } else c += x; }
  if (c || r.length) { r.push(c.trim()); rows.push(r); }
  return rows.filter(r => r.some(Boolean));
}
function num(s) {
  let t = String(s || '').replace(/[€\s\u00a0'’]|EUR/gi, '').replace(/[−–]/g, '-'); const m = t.match(/^([+-]?)([\d.,]+)([+-]|[SH])?$/i); if (!m) return null;
  let [, a, n, z] = m; const c = n.lastIndexOf(','), p = n.lastIndexOf('.'); n = c > p ? n.replace(/\./g, '').replace(',', '.') : p > c && (c >= 0 || n.length - p <= 3) ? n.replace(/,/g, '') : n.replace(/[.,]/g, '');
  const v = Math.round(parseFloat(n) * 100); return Number.isFinite(v) ? (a === '-' || z === '-' || /s/i.test(z || '') ? -v : v) : null;
}
const csvDate = s => { const m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/) || null; if (m) return validIso(m[0]) ? m[0] : null; const d = String(s || '').match(/^\s*(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})/); if (!d) return null; const i = `${d[3].length === 2 ? '20' + d[3] : d[3]}-${pad(d[2])}-${pad(d[1])}`; return validIso(i) ? i : null; };
/* Reihenfolge = Vorrang. Der erste Treffer je Feld gilt. */
const FIELDS = {
  date: [/^buchungstag$/, /^buchungsdatum$/, /^buchung$/, /^booking date$/, /^datum/, /^(completed date|abschlussdatum)/, /^date/, /^belegdatum/, /^(buchungszeit|umsatzdatum|transaktionsdatum|transaction date)/, /^(wertstellung|valuta|wert$)/, /^started date|^startdatum/],
  amount: [/^betrag( ?\((€|eur)\))?$/, /^umsatz( in (eur|€))?$/, /^amount( ?\(eur\))?$/, /^betrag/, /^umsatz( |\(|$)/, /^amount/, /^(netto|net)$/],
  neg: [/^(soll|ausgang|belastung|lastschrift|debit|paid out|geldausgang)/], pos: [/^(haben|eingang|gutschrift|credit|paid in|geldeingang)/],
  sh: [/^(soll ?\/ ?haben|s ?\/ ?h|kennzeichen)/], saldo: [/^saldo/, /^(balance|kontostand|guthaben)/], cur: [/^(währung|waehrung|currency|wkz)/], state: [/^(status|state|info$)/], fee: [/^(gebühr|fee)/],
  from: [/^(zahlungspflichtige|auftraggeber$|absender)/], to: [/^(zahlungsempfänger|empfänger$|empfaenger$)/],
  who: [/^empfänger\/zahlungspflichtiger/, /^(beg[uü]e?nstigter|auftraggeber ?\/|name zahlungsbeteiligter|partner ?name|payee|zahlungsbeteiligter|empfänger ?\/|name$|händler|description|beschreibung|gegenpartei|counterparty)/],
  type: [/^(buchungstext|umsatzart|umsatztyp|vorgang|type|typ$|art$|transaction type)/], text: [/^(verwendungszweck|payment reference|reference|zweck|notiz|memo|mitteilung|text$|betreff)/, /^buchungstext/]
};
function readCsv(text, today) {
  const R = cells(text.replace(/^\ufeff/, '')), clean = s => s.toLowerCase().replace(/\s+/g, ' ').trim(), map = r => { const h = r.map(clean), o = {}; for (const [k, l] of Object.entries(FIELDS)) for (const re of l) { const i = h.findIndex((c, i) => re.test(c) && !Object.values(o).includes(i)); if (i >= 0) { o[k] = i; break; } } return o; };
  const at = R.findIndex(r => { const m = map(r); return r.length > 2 && m.date !== undefined && (m.amount !== undefined || m.neg !== undefined || m.pos !== undefined) && !r.some(c => csvDate(c)); }); if (at < 0) return null;
  const m = map(R[at]), g = (r, k) => m[k] === undefined ? '' : r[m[k]] || '', o = { kind: 'konto', rows: [], start: null, end: null, from: null, to: null, skipped: 0 };
  /* Manche Banken schreiben S oder H in eine Spalte ohne Überschrift. */
  if (m.sh === undefined) { const i = R[at].findIndex((c, i) => !c && R.slice(at + 1, at + 6).every(r => /^[SH]$/.test(r[i] || ''))); if (i >= 0) m.sh = i; }
  for (const r of R.slice(at + 1)) {
    const date = csvDate(g(r, 'date')); let v = m.amount !== undefined ? num(g(r, 'amount')) : null; if (v === null) { const n = num(g(r, 'neg')), p = num(g(r, 'pos')); v = n ? -Math.abs(n) : p ? Math.abs(p) : null; }
    if (v !== null && /^s/i.test(g(r, 'sh'))) v = -Math.abs(v); const fee = num(g(r, 'fee')); if (v !== null && fee) v -= Math.abs(fee);
    if (!date || !v) { if (date || v) o.skipped++; continue; }
    if (/vorgemerkt|pending|reverted|declined|failed|ausstehend|offen/i.test(g(r, 'state')) || (g(r, 'cur') && !/^(eur|€)$/i.test(g(r, 'cur')))) { o.skipped++; continue; }
    const t = g(r, 'text') || '', cd = `${g(r, 'type')} ${t}`.match(/(?:auftraggeber|empfänger|zahlungspflichtiger):\s*(.+?)\s*(?:buchungstext:|kto\/iban:|blz\/bic:|$)/i)?.[1], who = v < 0 ? g(r, 'to') || g(r, 'who') || g(r, 'from') : g(r, 'from') || g(r, 'who') || g(r, 'to');
    o.rows.push({ date, v: Math.abs(v), sg: Math.sign(v), sure: true, sal: num(g(r, 'saldo')), who: who || cd || '', l: [g(r, 'type'), t.replace(/.*buchungstext:\s*/i, '')].filter(Boolean) });
  }
  if (!o.rows.length) return null;
  /* Kontostand aus den Zeilen über der Tabelle, etwa „Kontostand vom 23.12.2026: 1.234,56 €“. */
  for (const [i, r] of R.entries()) if (/kontostand|saldo/i.test(r[0]) && i !== at) { const v = r.slice(1).filter(c => !csvDate(c)).map(num).find(x => x !== null), d = `${r[0]} ${r[1] || ''}`.match(/\d{2}\.\d{2}\.\d{4}/); if (v == null) continue; if (OPEN.test(r[0])) o.start = v; else { o.end = v; if (d) o.to = csvDate(d[0]); } }
  return finish(o, today);
}

/* ---- Abgleich mit dem, was schon drinsteht ---- */
const alike = (a, b) => { const x = ' ' + norm(a), y = ' ' + norm(b), one = (p, q) => p.split(' ').some(w => w.length > 2 ? q.includes(' ' + w) : w.length === 2 && /[a-z]{2}/.test(w) && w !== 'de' && (q + ' ').includes(` ${w} `)); return one(x, y) || one(y, x); };
const TXTCAT = [['wohnen', /\bmiete\b|kaltmiete|warmmiete|nebenkosten|hausgeld/i], ['sparen', /sparplan|sparrate|tagesgeld|umbuchung|eigenes konto|depot/i], ['vers', /versicherung|haftpflicht/i], ['netz', /mobilfunk|internet|dsl/i], ['wohnen', /strom|gasabschlag|abschlag|stadtwerke/i], ['bildung', /semesterbeitrag|studiengebühr/i], ['gesund', /apotheke|praxis|zahnarzt/i], ['mobil', /tankstelle|parkhaus|deutschlandticket|d-ticket/i], ['essen', /restaurant|café|cafe|bäckerei|baeckerei|pizzeria|imbiss/i], ['reisen', /hotel|hostel/i]];
function importCat(state, r) {
  const n = norm(r.note), own = Object.hasOwn(state.rules, n) ? state.rules[n] : null, inc = r.amount > 0; if (own) return own;
  const rec = state.rec.find(x => norm(x.name) === n && x.amount > 0 === inc); if (rec) return rec.cat;
  if (inc && r.note === 'Gehalt') return 'gehalt';
  const b = inc ? bonusIncome(r.note) || (/arbeitgeber|erstattung.*ticket/i.test(r.raw) ? bonusIncome(r.raw) : null) : null; if (b) return bonusCat(b);
  const g = guessCat(r.note, state.rules) || TXTCAT.find(([, re]) => re.test(r.raw))?.[0] || null;
  /* Geld zurück vom Händler bleibt in der Kategorie der Ausgabe. */
  if (inc) return g && (INCOME.includes(g) || BRANDS.some(([x]) => x === r.note)) ? g : 'einnahme';
  return g && !INCOME.includes(g) ? g : null;
}
/* ---- Geld zurück ---- */
/* Derselbe Laden: gleicher Name, gleiche bekannte Marke oder gleiches erstes Wort, solange es nicht für viele Läden steht. */
const PLAIN = /^(restaurant|caf[eé]|bistro|hotel|apotheke|bäckerei|baeckerei|bäcker|metzgerei|praxis|stadt|haus|markt|tankstelle|shop|online|deutsche|deutscher|firma|verein|kino|theater|buchladen|buchhandlung|fahrrad)$/, brandOf = s => BRANDS.find(([, re]) => re.test(s))?.[0] || null;
function sameShop(a, b) {
  const x = norm(a), y = norm(b); if (!x || !y) return false; if (x === y) return true;
  const p = brandOf(a), q = brandOf(b); if (p || q) return p === q;
  const v = x.split(' '), w = y.split(' '); return v[0] === w[0] && v[0].length > 3 && (!PLAIN.test(v[0]) || (v[1]?.length > 3 && v[1] === w[1]));
}
const NOSHOP = /finanzamt|steuer|krankenkasse|versicherung|gehalt|\blohn\b|\brente\b|kindergeld|familienkasse|arbeitsagentur|bafög|zinsen|dividende/i, RETURN = /retoure|rückgabe|rueckgabe|rücksendung|ruecksendung|rückzahlung|rueckzahlung|erstattung|gutschrift|storno|refund/i;
/* Der Kauf, zu dem ein Eingang gehört: derselbe Laden, höchstens 130 Tage vorher, und es ist noch genug davon offen.
   Ein Teilbetrag gilt nur bei bekannten Marken oder wenn der Text von einer Rückgabe spricht. Müller, Otto und Norma können auch Menschen sein. */
function buyOf(all, r, rows, taken) {
  if (r.note === 'Gehalt' || NOSHOP.test(`${r.note} ${r.raw}`) || bonusIncome(r.note)) return null; const own = Object.hasOwn(all.rules, norm(r.note)) ? all.rules[norm(r.note)] : null; if (own && INCOME.includes(own)) return null;
  const brand = brandOf(r.note), part = (brand && !/^(Müller|OTTO|Norma)$/.test(brand)) || RETURN.test(r.raw), days = d => daysBetween(d, r.date), left = (key, amount, id) => -amount - (id ? backSum(all, id) : 0) - (taken.get(key) || 0);
  const l = [...all.tx.filter(t => t.amount < 0 && !t.rid && !t.goal && t.cat !== 'sparen').map(t => ({ key: t.id, of: { tx: t.id }, t, open: left(t.id, t.amount, t.id) })), ...rows.filter(x => x.amount < 0 && x.st === 'neu').map(x => ({ key: `#${x.i}`, of: { row: x.i }, t: x, open: left(`#${x.i}`, x.amount) }))]
    .filter(c => days(c.t.date) >= 0 && days(c.t.date) <= 130 && c.open >= r.amount && (part || c.open === r.amount) && sameShop(c.t.note, r.note)).sort((a, b) => (b.open === r.amount) - (a.open === r.amount) || days(a.t.date) - days(b.t.date));
  if (!l.length) return null; taken.set(l[0].key, (taken.get(l[0].key) || 0) + r.amount); return l[0];
}
/* st: neu, da = steht schon drin, anders = steht mit anderem Betrag drin, plan = kommt laut Vertrag erst noch. */
/* acc: Zu welchem Konto gehört der Auszug? Verglichen wird nur mit dem, was über dieses Konto lief, Umbuchungen eingeschlossen. */
function matchRows(all, rows, today, acc = null) {
  const state = { ...all, tx: flowsOf(all, acc), rec: all.rec.filter(r => (r.acc || null) === acc) }, cash = accountsOf(all).find(a => a.kind === 'bar' && a.id !== acc);
  const used = new Set(), out = rows.map((r, i) => ({ ...r, i })), order = [...out].sort((a, b) => a.date < b.date ? -1 : 1), dist = (r, t) => Math.abs(daysBetween(r.date, t.date));
  const take = (r, l, st) => { const t = l.filter(t => !used.has(t.id)).sort((a, b) => dist(r, a) - dist(r, b) - (alike(r.note, a.note) ? 2 : 0) + (alike(r.note, b.note) ? 2 : 0))[0]; if (!t) return false; used.add(t.id); r.st = st; r.tx = t.id; return true; };
  for (const r of order) take(r, state.tx.filter(t => t.amount === r.amount && (dist(r, t) <= 1 || (dist(r, t) <= 6 && (t.auto || t.rid || alike(r.note, t.note) || alike(r.raw, t.note)))) ), 'da');
  for (const r of order) if (!r.st) take(r, state.tx.filter(t => t.amount === r.amount && dist(r, t) <= 3), 'da');
  /* Gehalt und Sonderzahlung kommen oft in einer Überweisung, stehen hier aber einzeln. */
  for (const r of order) if (!r.st && r.amount > 0) { const l = state.tx.filter(t => t.amount > 0 && !used.has(t.id) && dist(r, t) <= 6 && (t.cat === 'gehalt' || t.bonus)); if (l.length > 1 && l.reduce((a, t) => a + t.amount, 0) === r.amount) { l.forEach(t => used.add(t.id)); r.st = 'da'; r.tx = l[0].id; } }
  for (const r of order) if (!r.st) take(r, state.tx.filter(t => t.rid && Math.sign(t.amount) === Math.sign(r.amount) && dist(r, t) <= 8 && Math.abs(t.amount - r.amount) < .5 * Math.abs(t.amount) && ((t.cat === 'gehalt' && r.note === 'Gehalt') || alike(r.note, t.note) || alike(r.raw, t.note))), 'anders');
  /* Von Hand gerundet eingetragen: gleicher Name, fast gleicher Tag, höchstens 15 % daneben. */
  for (const r of order) if (!r.st) take(r, state.tx.filter(t => !t.rid && !t.slip && !t.mv && Math.sign(t.amount) === Math.sign(r.amount) && dist(r, t) <= 2 && Math.abs(t.amount - r.amount) <= .15 * Math.abs(r.amount) && (alike(r.note, t.note) || alike(r.raw, t.note))), 'anders');
  for (const r of order) if (!r.st) { const v = state.rec.find(x => !x.until && !used.has(x.id) && Math.sign(x.amount) === Math.sign(r.amount) && x.next > r.date && daysBetween(r.date, x.next) <= 6 && Math.abs(x.amount - r.amount) < .5 * Math.abs(x.amount) && ((x.cat === 'gehalt' && r.note === 'Gehalt') || alike(r.note, x.name) || alike(r.raw, x.name))); if (v) { used.add(v.id); r.st = 'plan'; r.rid = v.id; } }
  for (const r of out) { r.st ||= 'neu'; r.cat = r.tx ? state.tx.find(t => t.id === r.tx).cat : r.rid ? state.rec.find(x => x.id === r.rid).cat : r.note === 'Bargeld' && cash ? '>' + cash.id : importCat(state, r); r.on = r.st !== 'da' && r.date <= today; }
  const taken = new Map(); for (const r of order) if (r.st === 'neu' && r.amount > 0) { const b = buyOf(all, r, out, taken); if (b) { r.of = b.of; r.cat = b.t.cat || r.cat; } }
  return out;
}
/* Übernehmen. Der Kontostand am Ende des Auszugs gilt, wenn er neuer ist als der bekannte. */
/* Beim ersten Start schätzt die App, was im Monat schon weg ist. Deckt der Auszug diese Zeit ab, ist die Schätzung doppelt. */
const START = 'Vor dem Start ausgegeben';
const guessOf = (state, o) => state.tx.find(t => t.note === START && !t.rid && o.from <= addDays(period(periodOf(t.date, startOf(state)), startOf(state)).from, 3) && o.to >= addDays(t.date, -3)) || null;
function applyRows(state, o, rows, now = Date.now(), drop = null, acc = null) {
  let n = 0; if (drop) state.tx = state.tx.filter(t => t.id !== drop); const made = new Map(), backs = [];
  for (const r of rows) {
    /* Das Gehalt hat die App am vereinbarten Tag gebucht, der Auszug kennt den echten. Danach richtet sich der Monat. */
    if (r.st === 'da' && !r.on) { const t = state.tx.find(t => t.id === r.tx); if (t?.auto && t.cat === 'gehalt') t.date = r.date; continue; }
    /* „>id“ ist eine Umbuchung auf ein eigenes Konto, „>“ allein das Girokonto. */
    if (r.on && r.cat?.[0] === '>') { const other = r.cat.slice(1) || null; state.moves.push({ id: uid(), date: r.date, amount: Math.abs(r.amount), from: r.amount < 0 ? acc : other, to: r.amount < 0 ? other : acc, note: '', c: now - 1 }); n++; continue; }
    if (!r.on) continue; const cat = r.cat || (r.amount > 0 ? 'einnahme' : 'sonst');
    if (r.st === 'anders') { const t = state.tx.find(t => t.id === r.tx); if (t) { t.amount = r.amount; t.date = r.date; n++; } continue; }
    const v = r.st === 'plan' && state.rec.find(x => x.id === r.rid);
    const t = { id: uid(), date: r.date, amount: r.amount, note: v ? v.name : r.note, cat, c: now - 1, ...(acc ? { acc } : {}), ...(v ? { rid: v.id, auto: true, ...(v.goal ? { goal: v.goal } : {}) } : {}) }; state.tx.push(t); n++; if (r.i != null) made.set(r.i, t); if (r.of && !INCOME.includes(cat)) backs.push([r, t]);
    if (v) v.next = advance(v.next, v.freq, v.day); else if (r.own && r.cat) state.rules[norm(r.note)] = cat;
  }
  /* Erst jetzt stehen alle Käufe fest. Die Rückgabe folgt ihrer Kategorie, außer du hast selbst gewählt. */
  for (const [r, t] of backs) { const buy = r.of.tx ? state.tx.find(x => x.id === r.of.tx) : made.get(r.of.row); if (buy) { t.of = buy.id; if (!r.own) t.cat = buy.cat; } }
  const b = state.settings.balance, a = acc && state.assets.find(a => a.id === acc);
  if (a) { if (o.end !== null && o.to && !o.diff && a.vals.every(v => v.d <= o.to)) a.vals = [...a.vals.filter(v => v.d !== o.to), { d: o.to, v: o.end, t: now }]; }
  else if (o.end !== null && o.to && !o.diff && (!b || o.to >= b.date)) state.settings.balance = { amount: o.end, date: o.to, ts: now };
  if (state.check && o.to > state.check.done) state.check.done = o.to;
  return n;
}
if (typeof module !== 'undefined') { module.exports = { med, guessOf, START, tiltOf, straighten, ocrFix, toLines, moneys, dates, readStatement, readCsv, cells, num, decode, tidy, whoOf, sameShop, buyOf, matchRows, applyRows, importCat, at, near, full, MONRE, MON, BRANDS, SALARY }; Object.assign(globalThis, module.exports); }
