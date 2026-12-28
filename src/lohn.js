/* Gehaltsabrechnung und Lohnsteuerbescheinigung lesen und verbuchen. Ohne Oberfläche. Nutzt die Zeilen aus lesen.js.
   Jeder Anbieter setzt die Abrechnung anders. Gesucht werden daher die Beschriftungen, der Wert steht rechts daneben oder darunter.
   Die Gegenprobe Brutto minus Abzüge gleich Netto zeigt, ob alles richtig gelesen ist. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'), require('./sonder.js'), require('./lesen.js'), require('./bon.js'));
const SLIP = {
  gross: [/gesamt[-\s]?brutto|brutto[-\s]?gesamt|summe (der )?brutto\w*/i, /brutto[-\s]?(lohn|gehalt|entgelt|verdienst)\b/i, /(?<![a-zäöü-])brutto(?=\s{2}|\s+[\d€]|\s*$)/i],
  tgross: [/steuer(pflichtiges|pfl\.?|liches|l\.)?[-\s]?brutto|lohnsteuer[-\s]?brutto|(?<![a-z])(l?st)\.?[-\s]?brutto/i],
  lst: [/lohnsteuer(?![-\s]?(brutto|klasse|bescheinigung|tage|merkmal|pflicht|freibetrag|abzug|hilfe|jahr))|(?<![a-z-])lst\b(?!\.?[-\s]?brutto)/i],
  soli: [/solidarit[a-zäöü]*(-?\s?zuschlag)?|(?<![a-z])soli(-?zuschlag)?\b|(?<![a-z])solz\b/i], kist: [/kirchensteuer(?!satz|-?\s?merkmal)|(?<![a-z])ki\.?-?st\b/i],
  kv: [/kranken-?vers[a-zäöü]*(?!\s?(nr|nummer))|kv[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])kv(?![a-z%\/-]|\s?(brutto|pfl|zuschuss|%))/i], rv: [/renten-?vers[a-zäöü]*(?!\s?(nr|nummer))|rv[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])rv(?![a-z%\/-]|\s?(brutto|pfl|nummer|nr|%))/i],
  av: [/arbeitsl[a-zäöü]*-?vers[a-zäöü]*|av[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])av(?![a-z%\/-]|\s?(brutto|pfl|%))/i], pv: [/pflege-?vers[a-zäöü]*|pv[-\s]?(an[-\s]?)?(beitrag|anteil)|(?<![a-z\/-])pv(?![a-z%\/-]|\s?(brutto|pfl|%))/i],
  net: [/gesetzl[a-z]*\.?\s?netto|netto[-\s]?(verdienst|lohn|gehalt|entgelt|gesamt)\b|gesamt[-\s]?netto/i, /(?<![a-zäöü-])netto(?=\s{2}|\s+[\d€]|\s*$)/i, /(?<=[a-z]{2}-)netto(?=\s{2}|\s+[\d€]|\s*$)/i],
  out: [/auszahlungs?[-\s]?betrag|(ü|ue?)berweisungs[-\s]?betrag|zahl[-\s]?betrag|auszahlung(?!s)|(?<![a-zäöü])[a-zäöü]{1,4}berweisung(?![a-z])|bank[-\s]?(ü|ue?)berweisung/i]
};
const DUTY = ['lst', 'soli', 'kist', 'rv', 'kv', 'av', 'pv'], YTDHEAD = /verdienstbescheinigung|jahressummen?|jahreswerte|aufgelaufene?|kumuli[a-z]*|summen? (lfd\.?|laufendes) jahr/i, YTDCOL = /jahr(es)?(summen?|werte?|betrag)?\b|kumul[a-z]*|aufgel[a-z.]*|\bytd\b/i;
const PAYK = [['ticket', /job-?\s?ticket|deutschland-?\s?ticket|d-ticket|firmenticket|monatskarte/i], ['fahrt', /fahrt?-?\s?(kosten|geld)|fahrgeld|wegegeld|fahrten? wohn|pendlerzu/i], ['weihnacht', /weihnacht|jahressonder|13\.\s?(monats)?(gehalt|lohn|entgelt)/i], ['urlaub', /(?<![a-zäöü])[a-zäöü]{0,2}rlaubsgeld|urlaubsgeld|zus[a-zä.]* urlaubs?/i], ['nach', /nachzahlung/i], ['praemie', /prämie|bonus|tantieme|provision|erfolgsbeteil|gewinnbeteil|ergebnisbeteil/i], ['sonst', /einmal-?\s?zahlung|sonderzahlung|sonderzuwendung|transformationsgeld|zusatzgeld|t-zug/i]];
const LONGMON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
function slipMonth(lines, today) {
  lines = lines.filter(l => !/eintritt|austritt|geboren|geb\.|geburt|befristet/i.test(l.t) || /abrechnung|zeitraum/i.test(l.t));
  const ok = (y, m) => { const s = `${y}-${pad(m)}`; return m >= 1 && m <= 12 && y > 2000 && s <= shiftMonth(today.slice(0, 7), 1) ? s : null; }, word = new RegExp(`(?<![a-zäöü])(${MONRE})[a-zäöü]*\\.?\\s*[-/']?\\s*(20\\d\\d)(?!\\d)`, 'i'), rough = /(?<![a-zäöü])(janu|febr|märz|apri|juni|juli|augu|sept|okto|nove|deze)\S{0,8}\s*(20\d\d)(?!\d)/i;
  const tries = [t => /abrechnung|nachweis|bezüge|monat|zeitraum|periode|für|verdienst|entgelt/i.test(t) && t.match(word), t => t.match(word), t => { const m = t.match(rough); return m && [m[0], m[1].slice(0, 3), m[2]]; }];
  for (const f of tries) for (const l of lines) { const m = f(l.t); const s = m && ok(+m[2], MON[m[1].toLowerCase()]); if (s) return s; }
  for (const l of lines) { const m = l.t.match(/(?<![\d.])(\d{1,2})\s?[./]\s?(20\d\d)(?!\d)/), s = m && ok(+m[2], +m[1]); if (s) return s; }
  for (const l of lines) { const m = l.t.match(/(\d{2})\.(\d{2})\.(20\d\d)\s*(?:bis|-|–)\s*\d{2}\.\2\.\3/), s = m && ok(+m[3], +m[2]); if (s) return s; }
  return null;
}
/* Manche Betriebe drucken statt des Kommas einen Strich durch die ganze Spalte. Übrig bleibt „1.72610“ oder „4125-“.
   Solche Zahlen verraten die Spalte. Was rechtsbündig darin steht, bekommt sein Komma zurück. */
function commaless(lines) {
  /* Der Strich selbst wird manchmal als 0, 1 oder Klammer mitgelesen: „1.366017“ und „1. 366{17“ sind 1.366,17. */
  for (const l of lines) for (let m; (m = l.t.match(/(?<![\d.,])\d{1,3}\.( ?)\d{3}([01Il|{}[\]!:;])\d\d(?=-?\s?\*?(?:\s|$))/) || l.t.match(/(?<![\d.,])\d{1,3}\.( )\d{3}\d\d(?=-?\s?\*?(?:\s|$))/));) { const e = m.index + m[0].length, cut = i => { l.t = l.t.slice(0, i) + l.t.slice(i + 1); l.xs.splice(i, 1); l.xe.splice(i, 1); }; if (m[2]) cut(e - 3); if (m[1]) cut(m.index + m[0].indexOf('.') + 1); }
  const RE = /(?<![\d.,/])(\d{1,3}(?:\.\d{3})+ ?\d{2}|\d{1,6} ?\d{2})(?=(-?)\s?\*?(?:\s|$))/g, all = [], w = [];
  for (const l of lines) for (const m of l.t.matchAll(RE)) { const j = m.index + m[1].length, d = m[1].replace(/\D/g, ''); if (d.length < 3) continue; all.push({ l, i: m.index, j, x2: l.xe[j - 1], y: l.y, sure: /\.\d{3} ?\d{2}$/.test(m[1]) || !!m[2] }); w.push((l.xe[j - 1] - l.xs[m.index]) / m[1].length); }
  const key = all.filter(a => a.sure); if (key.length < 3) return lines; const cw = med(w), mid = med(key.map(a => a.x2)), near0 = key.filter(a => Math.abs(a.x2 - mid) < 5 * cw); if (near0.length < 3) return lines;
  /* Auf einem schrägen Foto läuft die Spalte schief mit. */
  const sl = []; for (const a of near0) for (const b of near0) if (b.y - a.y > 6 * cw) sl.push((b.x2 - a.x2) / (b.y - a.y)); const k = sl.length > 5 ? med(sl) : 0, x0 = med(near0.map(a => a.x2 - k * a.y));
  const inCol = all.filter(a => Math.abs(a.x2 - x0 - k * a.y) < 1.4 * cw).sort((a, b) => b.i - a.i);
  for (const { l, j } of inCol) { const sp = l.t[j - 3] === ' ' ? 1 : 0, p = j - 2; l.t = l.t.slice(0, p - sp) + ',' + l.t.slice(p); l.xs.splice(p - sp, sp, l.xs[p]); l.xe.splice(p - sp, sp, l.xs[p]); const f = l.t.slice(0, p - sp).match(/(?<![\d.])$/); if (f) { l.t = l.t.slice(0, p - sp) + '0' + l.t.slice(p - sp); l.xs.splice(p - sp, 0, l.xs[p - sp]); l.xe.splice(p - sp, 0, l.xs[p - sp]); } }
  return lines;
}
/* Wie viele Wörter stehen da, die es nur auf einer Gehaltsabrechnung gibt? Ab drei ist es eine, auch wenn Beträge fehlen. */
const PAYW = [/lohnsteuer(?!bescheinigung)|(?<![a-z])lst\b/i, /kranken-?vers|(?<![a-z])kv\b/i, /renten-?vers|(?<![a-z])rv\b/i, /arbeitslosen-?v|(?<![a-z])av\b/i, /pflege-?vers|(?<![a-z])pv\b/i, /solidarit|(?<![a-z])soli?z?\b/i, /brutto/i, /netto/i, /(lohn|gehalts?|entgelt|verdienst|bezüge)-?\s?(und gehalts)?(abrechnung|mitteilung|nachweis)|payslip/i, /lohnart|steuerklasse|st\.?-?\s?kl|personal-?\s?n(umme)?r|sozialabgaben|ausbildungsverg|monatsentgelt|grundgehalt/i];
const paywords = txt => PAYW.filter(re => re.test(txt)).length;
/* Feste Anteile am Brutto: Rente und Arbeitslosigkeit immer, Pflege je nach Kindern und Bundesland. Krankenkasse 7 bis 10 %. */
const RATE = { rv: [.093, .036, .186], av: [.013], pv: [.017, .018, .023, .024, .029, .0205, .0155, .013, .0105, .008, .034, .036] }, near2 = (v, x) => Math.abs(v - x) <= 1.01, oneOff = (a, b) => { const x = String(a), y = String(b); return x.length > 2 && x.length === y.length && [...x].filter((c, i) => c !== y[i]).length === 1; };
/* Vordrucke zeigen Blöcke wie „KV RV AV PV Summe“ oder „Steuerbrutto Lohnsteuer Kirchensteuer Soli Summe“ in einer Zeile. Die letzte Zahl ist die Summe der vorigen. */
function sumRows(rows) {
  const out = { lst: [], kist: [], soli: [], kv: [], rv: [], av: [], pv: [] };
  for (const v of rows) for (let e = 2; e < v.length; e++) for (let a = Math.max(0, e - 4); a < e - 1; a++) {
    const p = v.slice(a, e); if (p.reduce((s, x) => s + x, 0) !== v[e] || p.filter(Boolean).length < 2) continue; const rest = [...p], take = (k, f) => { const i = rest.findIndex(f); if (i >= 0) out[k].push(rest.splice(i, 1)[0]); return i >= 0; };
    const r = Math.max(...p), t = p.length === 4 && p.every(x => x > 0) && p.find(x => p.some(y => near2(y, x * .013 / .093)));
    if (t) { take('rv', x => x === t); take('av', x => near2(x, t * .013 / .093)); rest.sort((x, y) => y - x); out.kv.push(rest[0]); out.pv.push(rest[1]); } else if (p.length < 4 && p.indexOf(r) === 0) { out.lst.push(r); rest.shift(); take('kist', x => near2(x, r * .08) || near2(x, r * .09)); if (rest.length) out[out.kist.at(-1) && rest.length < p.length - 1 ? 'soli' : 'kist'].push(rest[0]); }
  }
  return out;
}
/* Sucht die Beträge, mit denen Brutto minus Abzüge genau das Netto ergibt. Je weniger dafür gebogen werden muss, desto besser.
   cand: je Feld die Beträge neben der Beschriftung, any: alle Beträge auf dem Blatt, seen: welche Beschriftung da ist, row: Beträge aus Summenzeilen. */
function balance(cand, any, seen, row = {}) {
  const uniq = l => { l.sort((a, b) => a.c - b.c); return l.filter((x, i) => l.findIndex(y => y.v === x.v) === i); }, opt = k => (cand[k] || []).map((x, i) => ({ v: x.v, c: Math.min(i, 3) + (x.sum ? .5 : 0) })); let best = null;
  /* Eine Ziffer verlesen, die richtige Zahl steht aber noch einmal woanders auf dem Blatt, etwa beim Anteil des Arbeitgebers. */
  const twin = k => { const l = opt(k); return l.flatMap(x => any.filter(v => v !== x.v && oneOff(v, x.v)).map(v => ({ v, c: x.c + .8, any: 1 }))); };
  const top = Math.max(0, ...(cand.gross || []).map(x => x.v)), gs = uniq([...opt('gross'), ...opt('tgross').map(x => ({ ...x, c: x.c + 1.5 })), ...any.filter(v => v > (cand.net?.[0]?.v || 0)).map(v => ({ v, c: v > top ? 3 : 3.5 }))]).filter(x => x.v > 0).slice(0, 16), ns = uniq([...opt('net'), ...twin('net'), ...opt('out').map(x => ({ ...x, c: x.c + 1.5 })), ...any.map(v => ({ v, c: 3 }))]).slice(0, 24), bases = [...new Set(gs.map(x => x.v))];
  const free = k => [...twin(k), ...(row[k] || []).map(v => ({ v, c: .6, any: 1 })), ...(RATE[k] ? any.filter(v => bases.some(b => RATE[k].some(r => near2(v, b * r)))).map(v => ({ v, c: 1.2, any: 1 })) : k === 'kist' ? any.filter(v => [...(cand.lst || []).map(x => x.v), ...(row.lst || [])].some(t => near2(v, t * .08) || near2(v, t * .09))).map(v => ({ v, c: 1.2, any: 1 })) : [])], frees = Object.fromEntries(DUTY.map(k => [k, free(k)]));
  for (const g of gs) for (const n of ns) {
    if (n.v > g.v || n.v < g.v * .4 || (best && g.c + n.c >= best.c)) continue; const need = g.v - n.v;
    const own = k => uniq([...opt(k), ...frees[k], ...(k === 'kv' && !(cand.kv || []).length ? any.filter(v => v > g.v * .07 && v < g.v * .1).map(v => ({ v, c: 2.2, any: 1 })) : []), { v: null, c: seen[k] ? 2.5 : (cand[k] || []).length ? 3 : 0 }].filter(x => x.v === null || x.v < g.v * .45));
    const L = DUTY.map(own), go = (i, sum, c, pick) => {
      if (sum > need || (best && c >= best.c)) return;
      if (i === DUTY.length) { if (sum === need && (need > 0 || DUTY.filter(k => seen[k]).length < 2)) best = { c, g: g.v, n: n.v, pick }; return; }
      for (const x of L[i]) { if (x.any && x.v && pick.includes(x.v)) continue; go(i + 1, sum + (x.v || 0), c + x.c, [...pick, x.v]); }
    }; go(0, 0, g.c + n.c, []);
    /* Genau eine Zahl fehlt, ihre Beschriftung ist aber da: Kirchensteuer sind 8 oder 9 % der Lohnsteuer, Rente und Arbeitslosigkeit feste Anteile vom Brutto. */
    const p = DUTY.map(k => opt(k)[0]?.v ?? null), gap = need - p.reduce((a, v) => a + (v || 0), 0), lone = DUTY.filter((k, i) => p[i] === null && seen[k]);
    if (gap > 0) for (const k of lone) { const b = k === 'kist' ? p[0] : g.v, c = g.c + n.c + 1.2; if (b && ({ kist: [.08, .09], rv: [.093], av: [.013] }[k] || []).some(q => near2(gap, b * q)) && (!best || c < best.c)) best = { c, g: g.v, n: n.v, pick: p.map((v, i) => DUTY[i] === k ? gap : v) }; }
  }
  /* Zu viel gebogen heißt zufällig getroffen. Dann lieber nichts behaupten. */
  return best && best.c <= 8 && DUTY.filter((k, i) => seen[k] && best.pick[i] === null).length < 2 ? best : null;
}
/* Zeilen zwischen Netto und Auszahlung: Essen, Vermögenswirksames, Nachberechnung. Nur wenn sie genau aufgehen. */
function afterNet(lines, o, nl, ol) {
  const d = o.out - o.net; if (!d || !nl || !ol || nl.p !== ol.p || ol.y <= nl.y) return []; const l = lines.filter(x => x.p === nl.p && x.y > nl.y + 1 && x.y < ol.y - 1 && !/summe|gesamt|^\W*davon\b|jahr/i.test(x.t)).map(x => { const m = moneys(x).at(-1), t = x.t.match(/[A-Za-zÄÖÜäöüß][^\d]{2,}/)?.[0].split(/\s{2,}/)[0].trim(); return m && t && m.v ? { name: tidy(t.replace(/^[VU]e(?=bertr)/, 'Ue')).slice(0, 40), v: m.v, sg: m.sg } : null; }).filter(Boolean).slice(0, 12);
  for (const f of [x => x.sg < 0 ? -x.v : x.v, x => x.sg > 0 ? x.v : -x.v]) if (sumOf(l, f) === d) return l.map(x => ({ name: x.name, v: f(x) })); return [];
}
/* Wie verlässlich ist eine gelesene Abrechnung? Ab 100 stimmen Brutto, Abzüge und Netto überein. Danach wählt die App unter mehreren Lesedurchgängen. */
const slipScore = o => o?.kind !== 'lohn' ? (o ? 1 : 0) : (o.diff === 0 && o.net < o.gross ? o.open || o.calc || o.lost ? 80 : 100 : 0) + (o.ym ? 3 : 0) + ['gross', 'net', 'out', ...DUTY].filter(k => o[k] !== null).length + 2;
/* Fehlt die Beschriftung der Auszahlung: Es ist der Betrag, bei dem Netto und die Zeilen darunter genau aufgehen. */
function payBelow(lines, net, nl, like) {
  const l = lines.filter(x => x.p === nl.p && x.y > nl.y + 1).map(x => ({ t: x.t, m: moneys(x).at(-1) })).filter(x => x.m).slice(0, 14);
  for (const f of [m => m.sg < 0 ? -m.v : m.v, m => m.sg > 0 ? m.v : -m.v]) { let s = net, n = 0; for (const x of l) { if (n && s !== net && (like ? x.m.v === like && oneOff(s, like) : x.m.v === s)) return s; if (/summe|gesamt|^\W*davon\b/i.test(x.t)) continue; s += f(x.m); n++; } } return null;
}
/* part: auch dann etwas zurückgeben, wenn nicht alles lesbar war. */
function readSlip(pages, today, part) {
  const lines = commaless(pages.flatMap((p, n) => toLines(p).map(l => ({ ...l, p: n })))), words = t => /[a-zäöü]{4,}/i.test(t.replace(/EUR|laufend|monat/gi, ''));
  const heads = lines.flatMap((l, n) => { const m = l.t.match(YTDHEAD); return m ? [{ n, p: l.p, y: l.y, alone: !moneys(l).length && !/betrag|bezeichnung|monat(?![a-zäöü])|(?<![a-z])eur(?![a-z])/i.test(l.t) }] : []; }), colY = lines.filter(l => !moneys(l).length).flatMap(l => [...l.t.matchAll(/\S+(?: \S+)*/g)].filter(m => YTDCOL.test(m[0]) && m[0].length < 24).map(m => ({ p: l.p, y: l.y, ...at(l, m.index, m.index + m[0].length) })));
  const hit = {}, year = {}, seen = {}, pct = (l, x) => /^\s{0,2}(%|°\/|v\.?\s?h\.)/.test(l.t.slice(x.j));
  const isYear = (l, m) => colY.some(c => c.p === l.p && c.y < l.y && m.x2 > c.x - 4 && m.x < c.x2 + 6), amounts = l => moneys(l).filter(x => !pct(l, x));
  for (const [k, res] of Object.entries(SLIP)) res.forEach((re, rank) => lines.forEach((l, n) => {
    if (/^\W*(\S{1,2}\s+)?davon\b/i.test(l.t)) return;
    for (const m of l.t.matchAll(new RegExp(re.source, 'gi'))) {
      const i = m.index, j = i + m[0].length, near = l.t.slice(Math.max(0, i - 14), j + 16);
      if (/arbeitgeber|(?<![a-z])ag(?![a-z])/i.test(near.replace(m[0], ' ')) || /freibetrag|übertrag/i.test(near)) continue;
      const ms = amounts(l).filter(x => x.i >= j - 1), before = [], extra = /sonst|einmal|ebz|zusatz|kinderl|(?<![a-z])ez(?![a-z])|s\.\s?b\./i.test(l.t.slice(i, j + 22).split(/\s{2}/)[0]) ? 1 : 0; let from = j; const gap = l.t.indexOf('  ', j); if (gap > 0 && !ms.some(x => x.i < gap)) from = gap;
      for (const x of ms) { if (words(l.t.slice(from, x.i)) && !(extra && !before.length)) break; before.push(x); from = x.j; }
      let vals = before.map(x => ({ ...x, yr: isYear(l, x) })), src = l;
      /* Kopfzeile mit mehreren Beschriftungen: Der Wert steht darunter. Wörter zählen nur, wenn sie im Weg stehen. */
      if (!vals.length && !amounts(l).some(x => x.i > j)) {
        const box = at(l, i, j), over = b => [...b.t.matchAll(/\S+(?: \S+)*/g)].filter(q => b.xs[q.index] < box.x2 + 6 && b.xe[q.index + q[0].length - 1] > box.x - 6).map(q => q[0]).join('  ');
        /* Laufender Lohn und Einmalzahlung stehen oft in zwei Zeilen untereinander, dann zählt die Summe. */
        let y0 = l.y; for (const b of lines.slice(n + 1, n + 8)) {
          if (b.p !== l.p || b.y - y0 > (vals.length ? 1.9 : 3.4) * l.h) break; if (words(over(b)) || (vals.length && words(b.t))) { if (vals.length && /summe|gesamt/i.test(b.t) && !/jahr/i.test(b.t)) { const s = amounts(b).filter(x => x.x2 > box.x - 10 && x.x < box.x2 + 16).at(-1); if (s) vals = [{ ...s, yr: isYear(b, s) }]; break; } if (vals.length && b.y - y0 < 1.6 * l.h && /sonst|einmal|ega|ebz/i.test(b.t)) { y0 = b.y; continue; } break; }
          const o = amounts(b).filter(x => x.x2 > box.x - 10 && x.x < box.x2 + 16).sort((p, q) => Math.abs(p.x2 - box.x2) - Math.abs(q.x2 - box.x2))[0]; if (o && vals.length) vals[0].v += o.v; else if (o) { vals = [{ ...o, yr: isYear(b, o) }]; src = b; } if (o || !vals.length) y0 = b.y; }
        /* Auf schrägen Fotos rutscht der Betrag manchmal in eine eigene Zeile gleich darunter. */
        const b = lines[n + 1]; if (!vals.length && b?.p === l.p && b.y - l.y < 1.3 * l.h && !words(b.t)) vals = amounts(b).filter(x => x.x > box.x2).map(x => ({ ...x, yr: isYear(b, x) }));
      }
      /* Bei den großen Zahlen geht manchmal jeder Punkt und jedes Komma verloren: „222103“. */
      if (!vals.length && ['gross', 'net', 'out'].includes(k)) { const b = lines[n + 1], a = l.t.slice(j).match(/^\W*(\d{5,7})\W*$/) || (l.t.slice(j).trim().length < 3 && b?.p === l.p && b.y - l.y < 3 * l.h && b.t.match(/^\W*(\d{5,7})\W*$/)); if (a) (hit[k] ||= []).push({ v: +a[1], sg: 0, rank: rank + 5, extra: 0, q: 0, l, bare: 1 }); }
      if (!vals.length) { seen[k] ??= l; continue; }
      const late = !['net', 'out'].includes(k) && heads.some(h => h.p === l.p && h.alone && l.y > h.y), mons = vals.filter(x => !x.yr), yr = vals.find(x => x.yr);
      if (late) { if (mons[0]) year[k] ??= mons[0].v; continue; }
      if (yr) year[k] ??= yr.v; seen[k] ??= l; mons.forEach((x, q) => { (hit[k] ||= []).push({ v: x.v, sg: x.sg, rank, extra, q, l: src }); });
    }
  }));
  const pick = k => { const l = (hit[k] || []).filter(x => !x.q); if (!l.length) return null; const r = Math.min(...l.map(x => x.rank)), a = l.filter(x => x.rank === r), b = a.find(x => !x.extra) || a[0]; return { v: b.v, l: b.l, bare: b.bare, add: a.filter(x => x.extra && x !== b).reduce((s, x) => s + x.v, 0) }; };
  const o = { kind: 'lohn', ym: slipMonth(lines, today) }, add = {}, from = {};
  for (const k of Object.keys(SLIP)) { const p = pick(k); o[k] = p ? p.v : null; from[k] = p?.l || null; if (p?.bare) from[k + '?'] = true; if (p?.add) add[k] = p.add; }
  if (o.gross === null && o.tgross !== null) o.gross = o.tgross;
  const txt = lines.map(l => l.t).join('\n'), n = paywords(txt); if (o.net === null && o.out !== null && seen.out && /netto/i.test(seen.out.t)) o.net = o.out;
  const none = o.gross === null || (o.net === null && o.out === null), duty = DUTY.some(k => o[k] !== null); if ((none || !duty) && !(n >= 3)) return null; if (none && !part && !duty) return null;
  const rest = x => x.gross - DUTY.reduce((a, k) => a + (x[k] || 0), 0) - x.net;
  /* Steuer auf Einmalzahlungen steht oft in einer eigenen Zeile. Sie zählt mit, wenn die Gegenprobe damit aufgeht oder ohne sie nicht. */
  if (Object.keys(add).length && o.gross !== null) { const p = { ...o }; for (const k in add) p[k] += add[k]; if (o.net === null || Math.abs(rest(p)) < Math.abs(rest(o))) Object.assign(o, p); }
  /* Steuern und Sozialabgaben nur als Summe: Damit geht die Gegenprobe auch auf. */
  const sums = !DUTY.some(k => o[k] !== null) && o.gross !== null && lines.filter(l => /steuer|sozial|abgaben|abzüge/i.test(l.t) && !/brutto|netto|summe/i.test(l.t)).map(l => amounts(l).at(-1)?.v || 0), whole = sums && (o.net ?? o.out) !== null && sumOf(sums, x => x) === o.gross - (o.net ?? o.out);
  /* Geht es nicht auf, fehlt eine Zahl oder die falsche ist gewählt. */
  if (!whole && (o.gross === null || o.net === null || rest(o))) {
    const cand = {}; for (const k of Object.keys(SLIP)) { cand[k] = [...(hit[k] || [])].sort((a, b) => a.rank - b.rank || a.extra - b.extra || a.q - b.q).map(x => ({ v: x.v })); if (add[k]) cand[k].splice(1, 0, { v: o[k], sum: 1 }); }
    const any = [...new Set(lines.flatMap(l => /^\W*(\S{1,2}\s+)?davon\b|jahr/i.test(l.t) ? [] : amounts(l).filter(x => !isYear(l, x)).map(x => x.v)))].filter(v => v > 0).slice(0, 80), b = balance(cand, any, seen, sumRows(lines.filter(l => amounts(l).length > 2).map(l => amounts(l).map(x => x.v)))); if (b) { o.gross = b.g; o.net = b.n; DUTY.forEach((k, i) => { o[k] = b.pick[i]; }); if (o.out === null && !(hit.out || []).length) o.out = b.n; }
  }
  if (o.net === null && (whole || !seen.net) && o.out !== null && (whole || o.gross !== null && o.gross - DUTY.reduce((a, k) => a + (o[k] || 0), 0) === o.out)) o.net = o.out; const guess = o.net === null;
  if (guess && o.gross !== null && duty) o.net = o.gross - DUTY.reduce((a, k) => a + (o[k] || 0), 0);
  /* Eine Auszahlung ohne Punkt und Komma, über dem Brutto oder weit unter dem Netto gilt nur, wenn ein Betrag auf dem Blatt den Unterschied zum Netto erklärt. */
  if ((from['out?'] || o.out > o.gross || o.out < o.net * .3) && o.out !== null && o.net !== null && o.out !== o.net && !lines.some(l => amounts(l).some(x => x.v && x.v === Math.abs(o.out - o.net))) && !afterNet(lines, o, from.net, from.out).length) { o.out = null; seen.out ??= from.out; }
  if (o.out === null && o.net !== null && from.net) o.out = payBelow(lines, o.net, from.net);
  /* Die Auszahlung steht auf dem Blatt, war aber nicht lesbar: Dann ist das Netto nur eine Annahme. */
  if (o.out === null) { o.out = o.net; if (seen.out && o.out !== null) o.open = true; }
  /* Genau eine Abgabe steht auf dem Blatt, ihr Betrag war aber nicht lesbar: Dann ergibt sie sich aus dem Rest. Stehen ihre Ziffern irgendwo in der Zeile, gilt sie als gelesen. */
  if (!whole && o.gross !== null && o.net !== null && !guess) { const gap = rest(o), lone = DUTY.filter(k => o[k] === null && seen[k]); if (gap > 0 && lone.length === 1 && gap < o.gross * .4 && duty) { const k = lone[0]; o[k] = gap; if (!lines.some(l => SLIP[k].some(re => re.test(l.t)) && l.t.replace(/[.,\s]/g, '').includes(String(gap)))) o.calc = k; } }
  /* Auszahlung in einer Ziffer verlesen, die Zeilen dazwischen ergeben aber eine andere. */
  if (o.out !== null && o.net !== null && o.out !== o.net && from.net) { const v = payBelow(lines, o.net, from.net, o.out); if (v) o.out = v; }
  /* Auszahlung und Netto unterscheiden sich in einer einzigen, leicht verwechselbaren Ziffer: Dann war es ein Lesefehler. */
  if (o.gross !== null && o.net !== null && !guess && rest(o) === 0 && o.out !== o.net) { const a = String(o.out), b = String(o.net), d = a.length === b.length ? [...a].flatMap((c, i) => c === b[i] ? [] : [[c, b[i]].sort().join('')]) : []; if (d.length === 1 && ['38', '17', '56', '08', '06', '35', '68', '69', '89', '14', '49'].includes(d[0]) && !(from.net && from.out && lines.some(l => l.p === from.net.p && l.y > from.net.y + 2 && l.y < from.out.y - 2 && moneys(l).length))) o.out = o.net; }
  o.diff = o.gross === null || o.net === null || guess ? null : whole ? 0 : rest(o); o.year = year.gross || year.tgross ? year : null; if (n >= 3) o.sure = true;
  if (o.year && !(o.year.tgross ?? o.year.gross >= (o.tgross ?? o.gross) - 1)) o.year = null;
  o.after = o.net !== null && !guess ? afterNet(lines, o, from.net, from.out) : [];
  /* Zeilen für Sonderzahlungen und Zuschüsse. Abzüge und Sachbezüge sind kein Geld aufs Konto. */
  o.extra = []; const lost = new Set();
  lines.forEach(l => {
    if (heads.some(h => h.p === l.p && h.alone && l.y > h.y + 1 && !/brutto-?bezüge/i.test(l.t))) return;
    const f = PAYK.find(([, re]) => re.test(l.t)); if (!f || /sachbezug|geldwert|gwv|einbehalt|anspruch|resturlaub|abzug|tage\b|summe|brutto/i.test(l.t)) return;
    const lab = l.t.search(f[1]), m = moneys(l).filter(x => x.i > lab && !isYear(l, x)).at(-1); if (!m) lost.add(f[0]); if (!m || m.sg < 0 || m.v > (o.gross + o.out)) return;
    const flat = /pausch/i.test(l.t), free = /steuerfrei|st(euer)?\.?-?fr(ei|\.)|§\s?3|\bfrei\b/i.test(l.t) || /(?<=\s)F(?=\s)/.test(l.t.slice(lab)), pau = flat || /(?<=\s)P(?=\s)/.test(l.t.slice(lab)), way = ['ticket', 'fahrt'].includes(f[0]);
    const tax = way ? (/25\s?%|25,00\s?%/.test(l.t) ? 'frei' : free || pau ? 'weg' : /J\s+J/.test(l.t.slice(lab)) ? 'lohn' : 'weg') : free ? 'frei' : 'lohn', name = l.t.slice(lab).split(/\s{2,}/)[0].replace(/\s*[\d.,]+\s*(€|EUR)?\s*$/, '').trim();
    if (!o.extra.some(x => x.k === f[0] && x.v === m.v)) o.extra.push({ k: f[0], tax, v: m.v, name: name.length > 3 ? name.slice(0, 60) : BONUS[f[0]].name });
  });
  if ([...lost].some(k => !o.extra.some(x => x.k === k))) o.lost = true;
  /* Was auf dem Blatt steht, aber nicht lesbar war. Danach fragt die App. */
  o.miss = ['gross', ...DUTY, 'net', 'out'].filter(k => o[k] === null && (seen[k] || ['gross', 'out'].includes(k)));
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
/* Eine zweite, in sich stimmige Abrechnung für denselben Monat, etwa für eine Sonderzahlung. Übersichten mit Jahreswerten zählen nicht. */
const another = (a, b, page) => b.diff === 0 && b.net < b.gross && b.gross !== a.gross && b.out !== a.out && !toLines(page).slice(0, 8).some(l => /jahres(übersicht|uebersicht|werte|summen)|lohnkonto/i.test(l.t));
/* Mehrere Monate in einer PDF-Datei werden einzeln gelesen. */
/* want: was die App erwartet, etwa Gehalt. same: Alle Seiten sind Lesedurchgänge desselben Blatts. */
function readPages(pages, today, { want, same } = {}) {
  const cert = readCert(pages, today); if (cert) return [cert];
  const txt = pages.flat().map(i => i.s).join(' '), bank = /kontoauszug|kontostand|buchungstag|umsatzanzeige|(alter|neuer) saldo|verbuchungsdatum|kontoübersicht/i.test(txt), pay = /lohnsteuer|steuer-?\s?brutto|gesamt-?\s?brutto|entgeltabrechnung|gehaltsabrechnung|lohnabrechnung|brutto-?bezüge|entgeltnachweis/i.test(txt) && /netto|auszahlung/i.test(txt);
  const slips = () => {
    if (same) { const s = readSlip(pages, today); return s ? [s] : []; }
    const by = []; let skip = null;
    for (const p of pages) {
      const ym = slipMonth(toLines(p), today), one = pages.length > 1 ? readSlip([p], today) : null, had = one?.ym && by.find(b => b.ym === one.ym);
      if (one?.ym && !had) { by.push({ ym: one.ym, l: [p], s: one }); skip = null; }
      else if (had && another(had.s, one, p)) { had.second ??= { gross: one.gross, out: one.out }; skip = ym; }
      else if (by.length && (!ym || ym === by.at(-1).ym) && !skip) by.at(-1).l.push(p);
    }
    const mark = (s, b) => b?.second ? { ...s, second: b.second } : s;
    if (by.length > 1) return by.map(b => mark(b.s, b)); const s = readSlip(by[0]?.second ? by[0].l : pages, today); return s ? [mark(s, by[0])] : by.map(b => mark(b.s, b));
  };
  const st = () => { const o = readStatement(pages, today); return o ? [o] : []; };
  /* Wertpapierabrechnung: jede Seite mit eigenem Papier einzeln, sonst alles zusammen. */
  const isTrade = !pay && /wertpapier|isin|\bwkn\b|dividende|vorabpauschale/i.test(txt) && !(bank && /buchungstag|(alter|neuer) (saldo|kontostand)/i.test(txt)), trades = () => { const one = pages.length > 1 ? pages.map(p => readTrade([p], today)).filter(Boolean) : []; if (one.length > 1) return one; const t = readTrade(pages, today); return t ? [t] : one; };
  const n = paywords(txt), wage = want === 'lohn' && n >= 2;
  if (wage) { const r = slips(); if (r.length) return r; }
  for (const f of wage ? [] : isTrade ? [trades, st, slips] : pay && !(bank && /buchungstag|alter (saldo|kontostand)/i.test(txt)) ? [slips, st] : [st, slips]) { const r = f(); if (r.length) return r; }
  /* Steht mehr Gehalt als Einkauf darauf, ist es nie ein Kassenbon. Lieber fragt die App nach dem, was fehlt. */
  if (wage || n >= 3) { const s = readSlip(pages, today, true); if (s) return [s]; } if (want === 'lohn' || n >= 3) return [];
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
  /* Gibt es für den Monat schon ein eingelesenes Gehalt, gilt diese Buchung, auch wenn der Betrag weit abweicht. Sonst stünde es doppelt da. */
  const own = pays.find(t => t.slip === s.ym), near = pays.sort((a, b) => Math.abs(a.amount - base) - Math.abs(b.amount - base))[0], tx = own || (near && Math.abs(near.amount - base) < .5 * base ? near : null);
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
if (typeof module !== 'undefined') { module.exports = { slipScore, commaless, paywords, balance, readSlip, readCert, readPages, slipPlan, applySlip, slipYear, checkPays, slipMonth, DUTY, LONGMON }; Object.assign(globalThis, module.exports); }
