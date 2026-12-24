/* Für jeden Tag: was heute noch geht, was ein Kauf ändert, was du ständig einträgst und was ein gesprochener Satz meint. Ohne Oberfläche. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'), require('./sonder.js'), require('./einblick.js'));

/* ---- Heute ---- */
/* Tagesbetrag vom Morgen, gemessen an dem, was heute schon weg ist. next: Tagesbetrag ab morgen. */
function dayLeft(state, today) {
  const s = summary(state, periodOf(today, startOf(state)), today); if (!s.current || !s.daysLeft) return null;
  const spent = sumBy(state.tx.filter(t => t.date === today && isFree(t)), t => -t.amount), ration = Math.max(0, Math.floor((s.free + spent) / s.daysLeft));
  return { spent, ration, left: ration - spent, next: s.daysLeft > 1 ? Math.max(0, Math.floor(s.free / (s.daysLeft - 1))) : null, days: s.daysLeft, free: s.free };
}

/* ---- Vor dem Kauf ---- */
/* Bleibt vom Monat übrig, im Schnitt der letzten bis zu drei abgeschlossenen. null: noch keiner da. */
function monthRest(state, today) {
  const ym = periodOf(today, startOf(state)), l = [1, 2, 3].map(i => summary(state, shiftMonth(ym, -i), today)).filter(s => s.income > 0 && s.tx.some(isFree));
  return l.length ? Math.round(sumBy(l, s => s.free) / l.length) : null;
}
/* Tagesbetrag ab morgen, wie in der Übersicht. Am letzten Tag ist es der ganze Rest. */
const perNext = (free, days) => days && free > 0 ? Math.floor(free / Math.max(1, days - 1)) : 0;
/* Drei Wege: jetzt, im nächsten Monat, ansparen. fit: passt, knapp (weniger als die Hälfte am Tag bleibt) oder nicht. */
function buyCheck(state, a, today) {
  const ym = periodOf(today, startOf(state)), s = summary(state, ym, today), n = summary(state, shiftMonth(ym, 1), today), f = forecast(state, today), per = v => perNext(v, s.daysLeft);
  const now = { free: s.free - a, per: per(s.free - a), was: per(s.free), days: s.daysLeft, to: s.to, low: f ? { b: f.low.b - a, date: f.low.date } : null };
  const next = n.income + n.incomeOpen > 0 ? { from: n.from, ym: shiftMonth(ym, 1), pot: n.free, free: n.free - a } : null;
  return { now, next, rest: monthRest(state, today), fit: now.free < 0 ? 'nein' : now.per < now.was / 2 ? 'knapp' : 'ja' };
}
/* Rate auf volle Euro, damit am Ende sicher genug da ist. */
const buyRate = (a, months) => Math.ceil(a / months / 100) * 100;

/* ---- Was du ständig einträgst ---- */
/* Gleicher Wochentag und die letzten Wochen zählen mehr. Was heute schon drinsteht, fällt weg.
   Schwankt der Betrag, bleibt amount leer: Dann fragt die App danach, statt einen falschen einzutragen.
   Ist schon ein Betrag getippt (near), steht vorn, wer sonst genau so viel kostet. */
function habits(state, today, n = 6, near = null) {
  const o = {}, wd = d => toDate(d).getDay();
  for (const t of state.tx) {
    if (!isFree(t) || !t.note || t.amount >= 0 || t.set || t.sp || t.lent) continue; const age = daysBetween(t.date, today); if (age < 0 || age > 90) continue;
    const x = o[norm(t.note)] ||= { key: norm(t.note), l: [], score: 0, last: null }; x.l.push(t); x.score += (wd(t.date) === wd(today) ? 2 : 1) * (age <= 14 ? 3 : age <= 45 ? 2 : 1); if (!age) x.on = true; if (!x.last || t.date > x.last.date || (t.date === x.last.date && (t.c || 0) >= (x.last.c || 0))) x.last = t;
  }
  return Object.values(o).filter(x => x.l.length >= 2 && (near || !x.on)).map(x => {
    const v = x.l.map(t => -t.amount).sort((a, b) => a - b), mid = v[v.length >> 1], rec = [...x.l].sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 2).map(t => t.amount), same = rec[0] === rec[1], steady = same || v.at(-1) - v[0] <= mid * .15;
    return { key: x.key, name: x.last.note, cat: x.last.cat, acc: x.last.acc && accountsOf(state).some(a => a.id === x.last.acc) ? x.last.acc : null, amount: steady ? -x.last.amount : null, hit: near ? v.filter(a => a === near).length : 0, score: x.score };
  }).sort((a, b) => b.hit - a.hit || b.score * (b.amount ? 1.4 : 1) - a.score * (a.amount ? 1.4 : 1)).slice(0, n);
}

/* ---- Ein Satz, mehrere Buchungen ---- */
/* „Zwölf Euro fünfzig bei Rewe und vier Euro beim Bäcker“, getippt oder mit der Tastatur diktiert. */
const Z1 = { null: 0, ein: 1, eins: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 }, Z10 = { zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
function wordNum(w) {
  w = w.toLowerCase(); if (Object.hasOwn(Z1, w)) return Z1[w]; if (Object.hasOwn(Z10, w)) return Z10[w];
  let m = w.match(/^(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)und([a-zäöüß]+)$/); if (m && Object.hasOwn(Z10, m[2])) return Z1[m[1]] + Z10[m[2]];
  m = w.match(/^(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)?hundert(?:und)?([a-zäöüß]*)$/); if (!m) return null;
  const r = m[2] ? wordNum(m[2]) : 0; return r === null ? null : (m[1] ? Z1[m[1]] : 1) * 100 + r;
}
function wordsToDigits(t) {
  const num = x => /^\d/.test(x) ? +x : wordNum(x), ct = y => String(y).padStart(2, '0');
  /* Eine Zahl direkt hinter „Euro“ sind Cent, außer danach kommt wieder „Euro“. */
  return t.replace(/([a-zäöüß]+|\d+)\s*(?:euro|€)(?:\s+(?:und\s+)?([a-zäöüß]+|\d{1,2})\s+cent|\s+([a-zäöüß]+|\d{1,2})(?!\s*(?:euro|€)))?(?=[\s.,;!]|$)/gi, (all, a, c1, c2) => {
    const x = num(a), c = c1 ?? c2, y = c === undefined ? null : num(c); if (x === null) return all;
    return y === null || y > 99 ? `${x} €${c === undefined ? '' : all.slice(all.search(/euro|€/i)).replace(/^(euro|€)/i, '')}` : `${x},${ct(y)} €`;
  }).replace(/(^|\s)(\d{1,2}|[a-zäöüß]+)\s+cent(?=[\s.,;!]|$)/gi, (all, s, a) => { const x = num(a); return x === null || x > 99 ? all : `${s}0,${ct(x)} €`; });
}
const SAIDANY = new Set(['ich', 'habe', 'hab', 'wir', 'haben', 'bei', 'beim', 'für']), SAIDLOW = new Set(['im', 'in', 'an', 'am', 'auf', 'vom', 'von', 'zum', 'zur', 'der', 'dem', 'den', 'die', 'das', 'ein', 'eine', 'einen', 'noch', 'dann', 'und', 'mal']), SAIDEND = new Set(['ausgegeben', 'bezahlt', 'gezahlt', 'gekauft', 'geholt', 'gewesen']);
/* Füllwörter weg, aber keine Namen wie „Am Markt“ oder „Das Futterhaus“: Die sind großgeschrieben. */
function saidName(note) {
  const w = note.replace(/[.!?]+$/, '').split(/\s+/).filter(Boolean); let i = 0, j = w.length;
  while (i < j && (SAIDANY.has(w[i].toLowerCase()) || SAIDLOW.has(w[i]))) i++; while (j > i && SAIDEND.has(w[j - 1].toLowerCase())) j--; while (j > i && SAIDLOW.has(w[j - 1])) j--;
  const out = w.slice(i, j).join(' ').replace(/^[,;.\s]+|[,;\s]+$/g, ''); return out ? out[0].toUpperCase() + out.slice(1) : i || j < w.length ? '' : note;
}
/* So geschrieben wie beim letzten Mal, sonst mit großem Anfang. „dm“ schreibt sich klein. */
function spell(state, name) {
  const k = norm(name); if (!k) return name; let x = null; for (const t of state.tx) if (t.note && norm(t.note) === k && !(x && x.date > t.date)) x = t;
  return x ? x.note : k === 'dm' ? 'dm' : name;
}
const strongAmt = t => /(^|\s)[+-]?\d+(?:\.\d{3})*(?:[.,]\d{1,2}(?=\s|$)|(?:[.,]\d{1,2})?\s*(?:€|euro|eur)(?=\s|$))/i.test(t);
/* Liefert je Zahlung {amount, date, freq, plus, note}. Ein Teil ohne Betrag gehört zum Nachbarn: „8,50 Obst und Gemüse“. */
function parseSaid(text, today) {
  const t = wordsToDigits(text.trim()), bits = t.split(/\s*(?:[;\n]|,(?!\d)|\.\s+(?=[A-ZÄÖÜ\d]))\s*|\s+(?:und|sowie|danach|außerdem)\s+/).map(x => x.trim()).filter(Boolean), hard = bits.some(strongAmt), has = x => hard ? strongAmt(x) : !!parseQuick(x, today).amount, l = []; let wait = '';
  for (const b of bits) {
    if (has(b)) { l.push(wait ? `${wait} und ${b}` : b); wait = ''; }
    else if (l.length && /^(?:(?:vorgestern|gestern|heute|am)\s+)?[+-]?\d/i.test(l.at(-1))) l[l.length - 1] += ` und ${b}`; else wait = wait ? `${wait} und ${b}` : b;
  }
  if (l.length < 2) { const p = parseQuick(t, today); return p.amount ? [{ ...p, note: t === text.trim() && !/(^|\s)(ich|habe?|bei|beim|für)\s/i.test(t) ? p.note : saidName(p.note) }] : []; }
  if (wait) l[l.length - 1] += ` ${wait}`;
  const out = l.map(x => parseQuick(x, today)), days = [...new Set(out.map(p => p.date).filter(Boolean))]; let d = null;
  return out.map(p => { d = p.date || d; return { ...p, freq: null, date: days.length === 1 ? days[0] : d, note: saidName(p.note) }; });
}
if (typeof module !== 'undefined') { module.exports = { dayLeft, perNext, spell, monthRest, buyCheck, buyRate, habits, wordNum, wordsToDigits, saidName, parseSaid }; Object.assign(globalThis, module.exports); }
