/* Rechenlogik ohne Oberfläche. Beträge sind ganze Cent, Daten sind 'JJJJ-MM-TT'. */
const CATS = {
  wohnen: 'Wohnen', lebensmittel: 'Lebensmittel', essen: 'Restaurant und Café', mobil: 'Mobilität',
  shopping: 'Einkäufe', freizeit: 'Freizeit', gesund: 'Gesundheit', abos: 'Abos und Medien',
  vers: 'Versicherungen', netz: 'Handy und Internet', bildung: 'Bildung', reisen: 'Reisen',
  sonst: 'Sonstiges', sparen: 'Sparen', gehalt: 'Gehalt', einnahme: 'Andere Einnahmen'
};
const INCOME = ['gehalt', 'einnahme'];
const EXPENSE = Object.keys(CATS).filter(c => !INCOME.includes(c));
/* Eigene Kategorien stehen im Datenstand (state.cats) und werden hier zu den festen dazugelegt. Ihre Kennung beginnt mit x. */
const OWNCAT = /^x[a-z0-9]{3,}$/i;
function useCats(list = []) {
  for (const k of Object.keys(CATS)) if (OWNCAT.test(k)) delete CATS[k];
  for (const l of [INCOME, EXPENSE]) for (let i = l.length - 1; i >= 0; i--) if (OWNCAT.test(l[i])) l.splice(i, 1);
  for (const c of list) { CATS[c.id] = c.name; if (c.inc) INCOME.push(c.id); else EXPENSE.splice(EXPENSE.indexOf('sonst'), 0, c.id); }
}
const checkCats = (l, fail) => { if (l == null) return []; if (!Array.isArray(l) || !l.every(c => c && OWNCAT.test(c.id) && typeof c.name === 'string' && c.name.trim() && typeof c.icon === 'string' && /^[a-z]+$/.test(c.icon))) fail(); return l.map(c => ({ id: c.id, name: c.name.slice(0, 40), icon: c.icon, ...(c.inc ? { inc: true } : {}) })); };
const FREQ = { w1: 'jede Woche', w2: 'alle 2 Wochen', m1: 'jeden Monat', m3: 'alle 3 Monate', m6: 'alle 6 Monate', m12: 'jedes Jahr' };
/* Stichwörter für die erste Zuordnung. Was der Nutzer selbst wählt, geht immer vor. */
const WORDS = {
  gehalt: ['gehalt', 'lohn', 'ausbildungsvergütung', 'besoldung'],
  einnahme: ['kindergeld', 'bafög', 'erstattung', 'flohmarkt', 'dividende', 'zinsen', 'steuererstattung'],
  sparen: ['sparplan', 'tagesgeld', 'etf', 'rücklage', 'sparen'],
  wohnen: ['miete', 'nebenkosten', 'strom', 'stadtwerke', 'heizung', 'gas', 'rundfunk', 'gez', 'hausgeld', 'vattenfall', 'e.on', 'enbw', 'ikea', 'müll'],
  lebensmittel: ['rewe', 'edeka', 'aldi', 'lidl', 'penny', 'netto', 'kaufland', 'norma', 'tegut', 'denns', 'alnatura', 'bäcker', 'bäckerei', 'metzger', 'supermarkt', 'einkauf', 'wochenmarkt', 'getränke', 'flink'],
  essen: ['restaurant', 'café', 'cafe', 'kaffee', 'mensa', 'kantine', 'pizza', 'döner', 'burger', 'mcdonald', 'mcdonalds', 'subway', 'starbucks', 'lieferando', 'wolt', 'sushi', 'eis', 'bar', 'kneipe', 'mittagessen', 'imbiss'],
  mobil: ['tanken', 'tankstelle', 'aral', 'shell', 'esso', 'jet', 'bahn', 'db', 'deutschlandticket', 'bvg', 'hvv', 'mvv', 'vvs', 'uber', 'taxi', 'parken', 'werkstatt', 'tüv', 'kfz-steuer', 'fahrrad', 'adac', 'auto', 'bus', 'reifen'],
  netz: ['telekom', 'vodafone', 'o2', '1&1', 'congstar', 'internet', 'handy', 'handyvertrag', 'dsl', 'winsim', 'aldi talk', 'mobilfunk'],
  abos: ['netflix', 'spotify', 'disney', 'dazn', 'youtube', 'icloud', 'apple music', 'amazon prime', 'prime', 'audible', 'wow', 'sky', 'chatgpt', 'claude', 'google one', 'playstation plus', 'zeitung', 'adobe', 'abo'],
  vers: ['versicherung', 'haftpflicht', 'allianz', 'huk', 'ergo', 'axa', 'hausrat', 'berufsunfähigkeit', 'kfz-versicherung', 'cosmosdirekt'],
  gesund: ['apotheke', 'arzt', 'zahnarzt', 'fitness', 'fitnessstudio', 'mcfit', 'physio', 'brille', 'krankenkasse', 'friseur', 'dm', 'rossmann', 'drogerie', 'müller'],
  bildung: ['uni', 'studium', 'semesterbeitrag', 'kurs', 'buch', 'bücher', 'thalia', 'schule', 'udemy'],
  reisen: ['hotel', 'flug', 'airbnb', 'booking', 'urlaub', 'lufthansa', 'ryanair', 'eurowings', 'hostel', 'reise'],
  freizeit: ['kino', 'konzert', 'steam', 'nintendo', 'playstation', 'verein', 'theater', 'schwimmbad', 'museum', 'ticket', 'eventim', 'bowling', 'geschenk'],
  shopping: ['amazon', 'zalando', 'h&m', 'zara', 'mediamarkt', 'saturn', 'otto', 'ebay', 'vinted', 'about you', 'decathlon', 'kleidung', 'schuhe', 'action', 'tedi', 'obi', 'bauhaus', 'hornbach']
};

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const monthLen = (y, m) => new Date(y, m, 0).getDate();
const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
const onDay = (ym, day) => { const [y, m] = ym.split('-').map(Number); return `${ym}-${pad(Math.min(day, monthLen(y, m)))}`; };
const validIso = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && iso(toDate(s)) === s;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = s => (s || '').toLowerCase().replace(/[^a-zäöüß0-9&.+ -]/g, ' ').replace(/\s+/g, ' ').trim();

/* Farbschemata, die Werte stehen in app.css. */
const LOOKS = ['oliv', 'tinte', 'graphit', 'kiefer'];
function freshState() {
  return { v: 1, settings: { onboarded: false, demo: false, startDay: 1, payday: null, balance: null, lastBackup: null, changes: 0, ton: 'oliv', serie: 0, roll: null, reserve: 0, cards: null, imp: null },
    tx: [], rec: [], cats: [], budgets: {}, goals: [], rules: {}, dismissed: {}, backs: {}, check: null, sets: [], shift: {}, closed: {}, pays: {}, assets: [], trades: [], fsa: [], moves: [], me: null, tax: { way: null, trips: [], extra: [], years: {}, rules: {} } };
}

/* ---- Eingabe verstehen ---- */
function parseAmount(s) {
  const t = String(s ?? '').replace(/[€\s]/g, '').replace(/^[+-]/, '');
  if (!/^\d/.test(t)) return null;
  let u;
  if (/^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(t)) u = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d+([.,]\d{0,2})?$/.test(t)) u = t.replace(',', '.');
  else return null;
  const c = Math.round(parseFloat(u) * 100);
  return c > 0 && c < 1e11 ? c : null;
}
function parseQuick(text, today) {
  let t = ' ' + text + ' ', date = null, freq = null;
  const cut = (re, fn) => { t = t.replace(re, (...m) => fn(m) === false ? m[0] : ' '); };
  cut(/\s(vorgestern|gestern|heute)(?=\s)/i, m => { date = addDays(today, { vorgestern: -2, gestern: -1, heute: 0 }[m[1].toLowerCase()]); });
  if (!date) cut(/\s(?:am )?(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?(?=\s)/i, m => {
    const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : today.slice(0, 4);
    let s = `${y}-${pad(m[2])}-${pad(m[1])}`;
    if (!m[3] && s > today) s = `${y - 1}${s.slice(4)}`;
    if (!validIso(s)) return false;
    date = s;
  });
  for (const [re, f] of [[/\s(vierteljährlich|quartalsweise)(?=\s)/i, 'm3'], [/\shalbjährlich(?=\s)/i, 'm6'], [/\s(jährlich|jedes jahr)(?=\s)/i, 'm12'], [/\s(monatlich|jeden monat)(?=\s)/i, 'm1'], [/\s(wöchentlich|jede woche)(?=\s)/i, 'w1']])
    if (!freq) cut(re, () => { freq = f; });
  const num = /(\s)([+-]?)(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?:\s*(€|euro|eur)(?:\s(\d{2}))?)?(?=\s)/gi;
  const hits = [...t.matchAll(num)].map(m => ({ m, strong: !!m[4] || /[.,]\d{1,2}$/.test(m[3]) }));
  const hit = hits.find(h => h.strong) || hits[hits.length - 1];
  let amount = null, plus = false;
  if (hit) {
    const m = hit.m;
    amount = parseAmount(m[3]);
    if (amount && m[5] && !/[.,]/.test(m[3])) amount += +m[5];
    plus = m[2] === '+';
    t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length);
  }
  return { amount, date, freq, plus, note: t.replace(/\s+/g, ' ').trim() };
}
function guessCat(note, rules = {}) {
  const n = norm(note);
  if (!n) return null;
  if (Object.hasOwn(rules, n)) return rules[n];
  const first = n.split(' ')[0];
  if (first.length > 2) { const k = Object.keys(rules).find(r => r.split(' ')[0] === first); if (k) return rules[k]; }
  let best = null, len = 0;
  for (const [cat, list] of Object.entries(WORDS)) for (const w of list) {
    if (w.length <= len) continue;
    /* Kurze Wörter nur als ganzes Wort, damit "Bar" nicht in "Barbara" steckt. */
    if ((' ' + n + ' ').includes(' ' + w + ' ') || (w.length >= 5 && n.includes(w))) { best = cat; len = w.length; }
  }
  return best;
}

/* ---- Konten: Das Girokonto ist der Kontostand, weitere Konten und Bargeld sind Posten im Vermögen. ---- */
/* acc an einer Buchung ist die id des Postens, ohne acc zählt sie zum Girokonto.
   Umbuchungen liegen in moves und nicht bei den Buchungen. So sind sie nie Einnahme oder Ausgabe. from und to: null ist das Girokonto. */
const ACCT = ['giro', 'tag', 'bar'];
const accountsOf = state => state.assets.filter(a => ACCT.includes(a.kind) && !a.gone);
function flowsOf(state, acc = null) {
  const out = state.tx.filter(t => (t.acc || null) === acc);
  for (const m of state.moves || []) { const s = (m.to || null) === acc ? 1 : (m.from || null) === acc ? -1 : 0; if (s) out.push({ id: m.id, date: m.date, amount: s * m.amount, note: m.note || 'Umbuchung', cat: 'sonst', c: m.c, mv: true }); }
  return out;
}
/* „8 Bäcker bar“: bezahlt mit Bargeld. Nur klein geschrieben und am Ende, damit „Rote Bar“ eine Kneipe bleibt. */
function payWith(state, note) {
  const b = accountsOf(state).find(a => a.kind === 'bar'), m = b && note.match(/^(.+?)\s+(?:in )?bar$/);
  return m ? { note: m[1], acc: b.id } : { note, acc: null };
}
/* Womit wurde dieser Empfänger zuletzt bezahlt? */
function lastAcc(state, note) {
  const n = norm(note), t = n ? state.tx.reduce((m, t) => !t.rid && norm(t.note) === n && (!m || t.date >= m.date) ? t : m, null) : null;
  return t?.acc && accountsOf(state).some(a => a.id === t.acc) ? t.acc : null;
}
const checkMoves = (l, fail) => { const id = x => /^[a-z0-9]+$/i.test(x); if (l == null) return []; if (!Array.isArray(l)) fail(); for (const m of l) if (!m || !id(m.id) || !validIso(m.date) || !Number.isSafeInteger(m.amount) || m.amount <= 0 || (m.from != null && !id(m.from)) || (m.to != null && !id(m.to)) || (m.from || null) === (m.to || null) || typeof m.note !== 'string') fail(); return l; };

/* ---- Bankarbeitstage: An Wochenenden und diesen Feiertagen bucht keine Bank in Europa. ---- */
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - c % 4) % 7, f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114; return `${y}-${pad(Math.floor(f / 31))}-${pad(f % 31 + 1)}`; }
function bankOff(d) { const e = easter(+d.slice(0, 4)); return [0, 6].includes(toDate(d).getDay()) || ['01-01', '05-01', '12-25', '12-26'].includes(d.slice(5)) || d === addDays(e, -2) || d === addDays(e, 1); }
/* r.wd: fällt der Tag auf ein Wochenende oder einen Feiertag, kommt das Geld davor oder danach. r.next bleibt der vereinbarte Tag. */
function dueOn(r, d) { if (r.wd) while (bankOff(d)) d = addDays(d, r.wd === 'vor' ? -1 : 1); return d; }

/* ---- Wiederkehrende Zahlungen ---- */
function advance(date, freq, day) {
  if (freq[0] === 'w') return addDays(date, 7 * +freq.slice(1));
  return onDay(shiftMonth(date.slice(0, 7), +freq.slice(1)), day);
}
const perMonth = r => Math.round(r.freq[0] === 'w' ? r.amount * 52 / 12 / +r.freq.slice(1) : r.amount / +r.freq.slice(1));
const stopped = (r, date) => !!r.until && date > r.until;
/* once: { d, a } ändert den Betrag nur für die eine Zahlung mit diesem Fälligkeitstag. */
const dueAmount = (r, d) => r.once?.d === d ? r.once.a : r.amount;
function postDue(state, today, now = Date.now()) {
  let n = 0;
  for (const r of state.rec) {
    let guard = 0;
    while (dueOn(r, r.next) <= today && !stopped(r, r.next) && guard++ < 1000) {
      const date = dueOn(r, r.next);
      if (!state.tx.some(t => t.rid === r.id && t.date === date)) state.tx.push({ id: uid(), date, amount: dueAmount(r, r.next), note: r.name, cat: r.cat, rid: r.id, ...(r.acc ? { acc: r.acc } : {}), ...(r.goal ? { goal: r.goal } : {}), auto: true, c: now });
      if (r.once && r.once.d <= r.next) delete r.once;
      r.next = advance(r.next, r.freq, r.day); n++;
    }
  }
  return n;
}
function upcoming(state, from, to) {
  const out = [];
  for (const r of state.rec) {
    let d = r.next, guard = 0;
    while (dueOn(r, d) <= to && !stopped(r, d) && guard++ < 1000) { const date = dueOn(r, d); if (date >= from) out.push({ date, r: r.once?.d === d ? { ...r, amount: r.once.a } : r }); d = advance(d, r.freq, r.day); }
  }
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.r.amount - b.r.amount);
}
/* Spätester Kündigungstag. Ist er vorbei und verlängert sich der Vertrag, zählt die nächste Laufzeit. */
function cancelBy(r, today) {
  if (!r.end || r.until) return null;
  const at = i => { const end = onDay(shiftMonth(r.end.slice(0, 7), i * (r.renew || 0)), +r.end.slice(8)); return { end, by: onDay(shiftMonth(end.slice(0, 7), -(r.notice || 0)), +r.end.slice(8)) }; };
  let i = 0;
  while (r.renew && at(i).by < today && i < 600) i++;
  return at(i);
}
/* Kontostand-Vorschau: heutiger Stand plus alle bekannten Zahlungen. */
function forecast(state, today, days = 42) {
  let b = balanceNow(state, today);
  if (b === null) return null;
  const end = addDays(today, days), ev = [...upcoming(state, addDays(today, 1), end).filter(u => !u.r.acc).map(u => ({ date: u.date, a: u.r.amount, n: u.r.name })),
    ...flowsOf(state).filter(t => t.date > today && t.date <= end).map(t => ({ date: t.date, a: t.amount, n: t.note }))].sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : 0);
  const pts = [{ date: today, b }];
  for (const e of ev) { b += e.a; const l = pts[pts.length - 1]; if (l.date === e.date) { l.b = b; if (e.n) l.n = l.n ? l.n + ', ' + e.n : e.n; } else pts.push({ date: e.date, b, n: e.n }); }
  return { pts, end, low: pts.reduce((m, p) => p.b < m.b ? p : m) };
}

/* ---- Monat ---- */
/* Beginnt der Monat erst am 15. oder später, heißt er nach dem Folgemonat (27.11. bis 26.12. = Dezember). */
/* start ist ein fester Tag oder das Ergebnis von startOf: dann beginnt der Monat mit dem Tag, an dem das Gehalt wirklich kam. */
const beginOf = (ym, start) => typeof start === 'number' ? onDay(ym, start) : start.at[ym] || dueOn(start.r, onDay(ym, start.r.day));
function period(ym, start = 1) {
  const s = (typeof start === 'number' ? start : start.r.day) > 14 ? shiftMonth(ym, -1) : ym;
  return { from: beginOf(s, start), to: addDays(beginOf(shiftMonth(s, 1), start), -1) };
}
const payRec = state => state.rec.filter(r => r.cat === 'gehalt' && r.amount > 0 && r.freq === 'm1' && !r.until).sort((a, b) => b.amount - a.amount)[0] || null;
/* payday: true mit dem Gehalt, false fester Tag, null von selbst, wenn der feste Tag ohnehin der Gehaltstag ist. */
function startOf(state) {
  const { payday, startDay } = state.settings, r = payday === false ? null : payRec(state);
  if (!r || (!payday && Math.min(r.day, 28) !== startDay)) return startDay;
  const at = {}, own = {};
  for (const t of state.tx) {
    if (t.cat !== 'gehalt' || t.bonus || (t.rid ? t.rid !== r.id : t.amount * 2 < r.amount)) continue;
    const ym = t.date.slice(0, 7), far = k => Math.abs(daysBetween(onDay(k, r.day), t.date)), k = [ym, shiftMonth(ym, 1), shiftMonth(ym, -1)].sort((a, b) => far(a) - far(b))[0];
    /* Mehr als zehn Tage daneben ist es eine Nachzahlung oder ein anderer Arbeitgeber. Die Zahlung aus dem Vertrag geht vor. */
    if (far(k) <= 10 && (!at[k] || (t.rid && !own[k]))) { at[k] = t.date; own[k] = !!t.rid; }
  }
  return { r, at };
}
function periodOf(date, start = 1) {
  const ym = date.slice(0, 7);
  for (const k of [ym, shiftMonth(ym, 1), shiftMonth(ym, -1)]) { const p = period(k, start); if (date >= p.from && date <= p.to) return k; }
  return ym;
}
function summary(state, ym, today) {
  const p = period(ym, startOf(state)), s = { ...p, income: 0, incomeOpen: 0, fix: 0, fixOpen: 0, spent: 0, saved: 0, savedOpen: 0, cats: {}, tx: [], open: [] };
  for (const t of state.tx) {
    if (t.date < p.from || t.date > p.to) continue;
    s.tx.push(t);
    if (INCOME.includes(t.cat)) { s.income += t.amount; continue; }
    if (t.cat === 'sparen') { s.saved -= t.amount; continue; }
    s.cats[t.cat] = (s.cats[t.cat] || 0) - t.amount;
    if (t.rid) s.fix -= t.amount; else s.spent -= t.amount;
  }
  s.open = upcoming(state, p.from, p.to);
  for (const { r } of s.open) {
    if (INCOME.includes(r.cat)) s.incomeOpen += r.amount;
    else if (r.cat === 'sparen') s.savedOpen -= r.amount;
    else s.fixOpen -= r.amount;
  }
  s.daysLeft = today > p.to ? 0 : today < p.from ? daysBetween(p.from, p.to) + 1 : daysBetween(today, p.to) + 1;
  s.current = today >= p.from && today <= p.to;
  /* Die Reserve bleibt liegen und zählt deshalb nicht als frei. In vergangenen Monaten spielt sie keine Rolle mehr. */
  s.reserve = s.daysLeft ? state.settings.reserve || 0 : 0;
  s.free = s.income + s.incomeOpen - s.fix - s.fixOpen - s.spent - s.saved - s.savedOpen - s.reserve;
  return s;
}
function balanceNow(state, today) {
  const b = state.settings.balance;
  if (!b) return null;
  return flowsOf(state).reduce((a, t) => t.date <= today && (t.date > b.date || (t.date === b.date && t.c > b.ts)) ? a + t.amount : a, b.amount);
}
/* Durchschnitt der letzten bis zu 3 abgeschlossenen Monate, in denen es Buchungen gab. */
function averages(state, ym, today) {
  const months = [1, 2, 3].map(i => summary(state, shiftMonth(ym, -i), today)).filter(s => s.tx.length);
  const out = {};
  for (const s of months) for (const [c, v] of Object.entries(s.cats)) out[c] = (out[c] || 0) + v;
  for (const c in out) out[c] = Math.round(out[c] / months.length);
  return { cats: out, n: months.length };
}

/* ---- Abos erkennen ---- */
function detect(state) {
  const groups = {};
  for (const t of state.tx) if (!t.rid && t.note && !t.goal && !t.bonus) (groups[norm(t.note) + (t.amount < 0 ? '-' : '+')] ||= []).push(t);
  const known = new Set(state.rec.map(r => norm(r.name)));
  const out = [];
  for (const [k, list] of Object.entries(groups)) {
    const key = k.slice(0, -1);
    if (list.length < 2 || known.has(key) || state.dismissed['abo:' + key]) continue;
    list.sort((a, b) => a.date < b.date ? -1 : 1);
    const gaps = list.slice(1).map((t, i) => daysBetween(list[i].date, t.date));
    const freq = [['w1', 6, 8], ['m1', 26, 35], ['m3', 85, 96], ['m12', 355, 375]].find(([, a, b]) => gaps.every(g => g >= a && g <= b))?.[0];
    if (!freq) continue;
    const am = list.map(t => Math.abs(t.amount)), last = list[list.length - 1], same = am.every(a => a === am[0]);
    const close = Math.max(...am) <= Math.min(...am) * 1.15;
    if (!close || list.length < (freq === 'w1' ? 4 : same ? 2 : 3)) continue;
    const day = +last.date.slice(8);
    out.push({ key, name: last.note, amount: last.amount, cat: last.cat, freq, day, next: advance(last.date, freq, day), ids: list.map(t => t.id) });
  }
  return out;
}

/* ---- Hinweise: nur was eine Entscheidung braucht ---- */
function hints(state, today) {
  const out = [], ym = periodOf(today, startOf(state)), s = summary(state, ym, today);
  for (const r of state.rec) {
    const c = cancelBy(r, today)?.by;
    if (c && c >= today && daysBetween(today, c) <= 45 && !state.dismissed['frist:' + r.id + c]) out.push({ type: 'frist', id: 'frist:' + r.id + c, r, date: c });
  }
  const f = forecast(state, today), low = f && f.pts.find(p => p.b < 0);
  if (low && f.pts[0].b >= 0 && !state.dismissed['minus:' + low.date]) out.unshift({ type: 'minus', id: 'minus:' + low.date, date: low.date, b: low.b });
  for (const d of detect(state)) out.push({ type: 'abo', id: 'abo:' + d.key, d });
  const len = daysBetween(s.from, s.to) + 1, gone = daysBetween(s.from, today) + 1;
  for (const { c, total: b } of budgetsOf(state, ym, today)) {
    const v = s.cats[c] || 0, id = `budget:${c}:${ym}`;
    if (state.dismissed[id]) continue;
    if (v > b) out.push({ type: 'over', id, cat: c, by: v - b });
    else if (gone >= 7) {
      const open = s.open.filter(o => o.r.cat === c).reduce((a, o) => a - o.r.amount, 0);
      const fix = s.tx.filter(t => t.cat === c && t.rid).reduce((a, t) => a - t.amount, 0);
      const proj = fix + open + Math.round((v - fix) / gone * len);
      if (proj > b * 1.1) out.push({ type: 'pace', id, cat: c, proj, budget: b });
    }
  }
  return out;
}
/* Liegt das Geld für ein Ziel auf einem eigenen Konto, zählt dessen Stand. */
const goalAcc = (state, g) => g.acc && state.assets.find(a => a.id === g.acc && !a.gone);
function goalInfo(state, g, today) {
  const acc = goalAcc(state, g), saved = acc ? Math.max(0, assetValue(state, acc, today) || 0) : g.start - state.tx.reduce((a, t) => t.goal === g.id && t.date <= today ? a + t.amount : a, 0);
  const r = state.rec.find(r => r.goal === g.id);
  let done = null;
  if (saved < g.target && r) { const n = Math.ceil((g.target - saved) / -r.amount); if (n < 1200) { done = r.next; for (let i = 1; i < n; i++) done = advance(done, r.freq, r.day); } }
  return { saved, rate: r ? -r.amount : 0, done, rec: r };
}

/* Geld ausgelegt: lent = { v: Betrag, der zurückkommt, who, got: Tag, an dem er kam }. */
const checkLent = t => t.lent == null || (Number.isSafeInteger(t.lent.v) && t.lent.v > 0 && t.lent.v <= -t.amount && typeof t.lent.who === 'string' && (t.lent.got == null || validIso(t.lent.got)));
function lentOpen(state) {
  const g = {};
  for (const t of state.tx) if (t.lent && !t.lent.got) { const k = norm(t.lent.who), o = g[k] ||= { key: k, who: t.lent.who, items: [], sum: 0 }; o.items.push(t); o.sum += t.lent.v; }
  return Object.values(g).sort((a, b) => b.sum - a.sum);
}

/* Geld zurück: of = id des Kaufs, zu dem die Zahlung gehört. */
const backSum = (state, id) => state.tx.reduce((a, t) => t.of === id && t.amount > 0 ? a + t.amount : a, 0);
/* Wechselt ein Kauf die Kategorie, zieht seine Rückgabe mit. was: Kategorien vor der Änderung, aus catsNow. */
const catsNow = state => new Map(state.tx.map(t => [t.id, t.cat]));
function alignBacks(state, was) {
  const buys = new Map(state.tx.map(t => [t.id, t]));
  for (const t of state.tx) { const b = t.of && buys.get(t.of); if (b && was.has(b.id) && was.get(b.id) !== b.cat && !INCOME.includes(b.cat)) t.cat = b.cat; }
}
/* Käufe, zu denen eine Rückzahlung passen kann, der passendste zuerst. Ohne Text die letzten Käufe. same: derselbe Laden? */
function buysFor(state, { note = '', amount = 0, date, self = null }, same) {
  const open = t => -t.amount - state.tx.reduce((a, x) => x.of === t.id && x.id !== self && x.amount > 0 ? a + x.amount : a, 0), n = note.trim();
  return state.tx.filter(t => t.amount < 0 && !t.goal && t.cat !== 'sparen' && t.id !== self && t.date <= date && daysBetween(t.date, date) <= 365 && (!n || same(t.note, n))).map(t => ({ t, open: open(t) })).filter(x => x.open > 0)
    .sort((a, b) => (b.open === amount) - (a.open === amount) || (b.open >= amount) - (a.open >= amount) || (a.t.date < b.t.date ? 1 : a.t.date > b.t.date ? -1 : b.t.c - a.t.c)).slice(0, 12);
}

/* ---- Sicherung ---- */
function checkBackup(o) {
  const amt = Number.isSafeInteger, str = x => typeof x === 'string', cat = c => Object.hasOwn(CATS, c), safeId = x => /^[a-z0-9]+$/i.test(x);
  const fail = () => { throw new Error('Die Datei ist keine gültige Sicherung.'); };
  if (!o || o.v !== 1) fail();
  const own = checkCats(o.cats, fail); useCats(own);
  if (!Array.isArray(o.tx) || !Array.isArray(o.rec) || !Array.isArray(o.goals) || !o.settings) fail();
  for (const t of o.tx) if (!safeId(t.id) || !validIso(t.date) || !amt(t.amount) || !cat(t.cat) || !str(t.note) || !checkTxTax(t) || !checkTxBonus(t) || (t.set != null && !safeId(t.set)) || (t.acc != null && !safeId(t.acc)) || (t.slip != null && !/^20\d\d-\d\d$/.test(t.slip)) || (t.sp != null && !safeId(t.sp)) || (t.of != null && !safeId(t.of)) || !checkLent(t)) fail();
  for (const r of o.rec) if (!safeId(r.id) || !validIso(r.next) || !amt(r.amount) || !cat(r.cat) || !Object.hasOwn(FREQ, r.freq) || !str(r.name) || !(r.day >= 1 && r.day <= 31) || (r.end && !validIso(r.end)) || (r.until && !validIso(r.until)) || (r.acc != null && !safeId(r.acc)) || (r.wd != null && !['vor', 'nach'].includes(r.wd)) || (r.no != null && !str(r.no)) || (r.once != null && (!validIso(r.once.d) || !amt(r.once.a)))) fail();
  for (const g of o.goals) if (!safeId(g.id) || !str(g.name) || !amt(g.target) || !amt(g.start) || (g.acc != null && !safeId(g.acc))) fail();
  for (const [c, b] of Object.entries(o.budgets || {})) if (!cat(c) || !amt(b)) fail();
  const { farbe, ...set } = o.settings, f = freshState(), d = +set.startDay, assets = checkAssets(o.assets, fail);
  return { ...f, ...o, settings: { ...f.settings, ...set, payday: typeof o.settings.payday === 'boolean' ? o.settings.payday : null, startDay: d >= 1 && d <= 28 ? Math.floor(d) : 1, ton: LOOKS.includes(set.ton) ? set.ton : ['graphit', 'kiefer'].includes(farbe) ? farbe : 'oliv', serie: o.settings.serie >= 0 && o.settings.serie < 1e4 ? Math.floor(o.settings.serie) : 0, reserve: amt(o.settings.reserve) && o.settings.reserve > 0 ? o.settings.reserve : 0, cards: Array.isArray(o.settings.cards) ? o.settings.cards.filter(str) : null, imp: validIso(o.settings.imp) ? o.settings.imp : null, roll: /^\d{4}-\d\d$/.test(o.settings.roll) ? o.settings.roll : null }, cats: own, budgets: o.budgets || {}, rules: o.rules || {}, dismissed: o.dismissed || {}, backs: Object.fromEntries(Object.entries(o.backs || {}).filter(([, v]) => typeof v === 'boolean')), ...checkInsight(o), moves: checkMoves(o.moves, fail), me: o.me && str(o.me.name) && str(o.me.addr) ? { name: o.me.name, addr: o.me.addr } : null, pays: checkPays(o.pays), assets, trades: checkTrades(o.trades, fail, assets), fsa: checkFsa(o.fsa), tax: checkTax(o.tax, fail) };
}

/* ---- Beispieldaten (erfunden), immer passend zum heutigen Datum ---- */
function demoState(today) {
  const st = freshState(), ym = today.slice(0, 7), c = 1;
  st.settings.onboarded = st.settings.demo = true;
  const start = shiftMonth(ym, -5);
  const rec = (name, eur, cat, day, freq = 'm1', from = start, extra = {}) => st.rec.push({ id: uid(), name, amount: Math.round(eur * 100), cat, freq, day, next: onDay(from, day), ...extra });
  rec('Gehalt', 2480, 'gehalt', 1);
  rec('Miete', -780, 'wohnen', 3);
  rec('Strom', -62, 'wohnen', 15);
  rec('Deutschlandticket', -63, 'mobil', 2);
  const inDays = addDays(today, 50);
  rec('Handyvertrag', -19.99, 'netz', 20, 'm1', start, { end: inDays, notice: 1, renew: 12 });
  rec('Internet', -39.99, 'netz', 28);
  rec('Haftpflicht', -54.9, 'vers', 10, 'm12', shiftMonth(ym, 2));
  rec('Netflix', -13.99, 'abos', 27);
  const g = { id: uid(), name: 'Urlaub in Portugal', target: 150000, start: 20000 };
  st.goals.push(g);
  rec(g.name, -150, 'sparen', 5, 'm1', start, { goal: g.id });
  const shops = [['REWE', 38.4, 'lebensmittel', 4], ['Lidl', 24.15, 'lebensmittel', 7], ['Café Lotte', 7.8, 'essen', 6], ['Tanken', 52.3, 'mobil', 14], ['dm', 16.45, 'gesund', 13], ['Pizza', 14.5, 'essen', 11], ['Kino', 12.5, 'freizeit', 19], ['Zalando', 59.95, 'shopping', 23]];
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  shops.forEach(([note, eur, cat, gap], i) => {
    for (let d = addDays(`${start}-01`, i); d <= today; d = addDays(d, Math.max(1, Math.round(gap * (0.7 + rnd() * 0.7)))))
      st.tx.push({ id: uid(), date: d, amount: -Math.round(eur * (0.7 + rnd() * 0.6) * 100), note, cat, c });
  });
  for (let i = 3; i >= 0; i--) { const d = onDay(shiftMonth(ym, -i), 8); if (d <= today) st.tx.push({ id: uid(), date: d, amount: -1099, note: 'Spotify', cat: 'abos', c }); }
  const buy = (note, eur, cat, m, day, x) => { const d = onDay(shiftMonth(ym, -m), day); if (d <= today) st.tx.push({ id: uid(), date: d, amount: -Math.round(eur * 100), note, cat, c, ...x }); };
  buy('Monitor', 239, 'shopping', 2, 9); buy('Fachbuch Statistik', 44.9, 'bildung', 3, 17); buy('Brille', 189, 'gesund', 4, 12); buy('Spende Rotes Kreuz', 60, 'sonst', 1, 11); buy('Schornsteinfeger', 74, 'wohnen', 2, 21);
  const nov = shiftMonth(ym, -1); st.tx.push({ id: uid(), date: onDay(nov, 27), amount: 78000, note: 'Weihnachtsgeld', cat: 'gehalt', c, bonus: { k: 'weihnacht', tax: 'lohn', memo: 'ein halbes Monatsgehalt laut Tarif' } });
  st.tax.rules['fachbuch statistik'] = 'arbeitsmittel'; st.backs.deutschlandticket = true;
  rec('ETF-Sparplan', -100, 'sparen', 7);
  st.budgets = { lebensmittel: 32000, essen: 9000, shopping: 8000 };
  postDue(st, today, c);
  /* Netflix wurde vor zwei Monaten teurer, der Kurz-Check hat zwei offene Tage, eine Reise ist als Sammlung angelegt. */
  const nf = st.rec.find(r => r.name === 'Netflix'), nl = st.tx.filter(t => t.rid === nf.id).sort((a, b) => a.date < b.date ? -1 : 1); nl.slice(0, -2).forEach(t => { t.amount = -1299; });
  const gap = [addDays(today, -3), addDays(today, -1)]; st.tx = st.tx.filter(t => t.auto || !gap.includes(t.date)); st.check = { done: addDays(today, -5), since: addDays(today, -33) };
  const trip = { id: uid(), name: 'Wochenende in Leipzig', from: onDay(shiftMonth(ym, -2), 9), to: onDay(shiftMonth(ym, -2), 11), limit: 35000 }; st.sets.push(trip);
  [['Bahn', 58.8, 'reisen', 9], ['Hotel', 164, 'reisen', 9], ['Restaurant', 41.5, 'essen', 10], ['Museum', 18, 'freizeit', 10], ['Bäcker', 7.4, 'essen', 11]].forEach(([n, e, k, d]) => st.tx.push({ id: uid(), date: onDay(shiftMonth(ym, -2), d), amount: -Math.round(e * 100), note: n, cat: k, c, set: trip.id }));
  st.settings.balance = { amount: 164230, date: today, ts: Date.now() };
  const back = m => addDays(`${shiftMonth(ym, -m)}-01`, -1), line = l => l.map((v, i) => ({ d: back(l.length - 1 - i), v: v * 100 })), feed = st.rec.find(r => r.name === 'ETF-Sparplan').id;
  st.assets = [
    { id: uid(), name: 'Tagesgeld', kind: 'tag', vals: line([5200, 5210, 5220, 5231, 5242, 5253]) },
    { id: uid(), name: 'Welt-ETF', kind: 'depot', art: 'etf', bank: 'Musterbank', feed, vals: [{ d: back(14), v: 640000 }] },
    { id: uid(), name: 'Nordlicht Energie', kind: 'depot', art: 'aktie', bank: 'Broker Beispiel', vals: [{ d: back(9), v: 96000 }] },
    { id: uid(), name: 'Bitcoin', kind: 'krypto', bank: 'Broker Beispiel', vals: [{ d: back(13), v: 60000 }] },
    { id: uid(), name: 'Auto', kind: 'sach', vals: line([6800, 6720, 6640, 6560, 6480, 6400]) },
    { id: uid(), name: 'Studienkredit', kind: 'schuld', vals: line([4300, 4200, 4100, 4000, 3900, 3800]) }];
  st.assets[0].bank = 'Musterbank'; st.fsa = [{ b: 'Musterbank', v: 60000 }, { b: 'Broker Beispiel', v: 20000 }];
  /* Depot: ein ETF mit Sparplan, eine Aktie mit Dividende und Teilverkauf, etwas Krypto. Kurse und Namen sind erfunden. */
  const [, etf, akt, btc] = st.assets, trade = (a, t, d, n, v, x = {}) => d <= today && st.trades.push({ id: uid(), a: a.id, t, d, n, v: Math.round(v * 100), fee: 0, tax: 0, c, ...x }), on = (m, d) => onDay(shiftMonth(ym, -m), d), price = [76.2, 78.4, 77.1, 80.3, 82.6, 81.2, 84.9, 86.4, 85.1, 88.7, 91.3, 90.2, 93.8, 96.1, 97.4];
  trade(etf, 'kauf', on(14, 7), 78, 78 * price[0], { fee: 490 }); for (let m = 13; m > 5; m--) trade(etf, 'kauf', on(m, 7), +(100 / price[14 - m]).toFixed(4), 100);
  for (const t of st.tx) if (t.rid === feed) { const m = (+today.slice(0, 4) - +t.date.slice(0, 4)) * 12 + +today.slice(5, 7) - +t.date.slice(5, 7); trade(etf, 'kauf', t.date, +(100 / price[14 - m]).toFixed(4), 100); }
  for (const m of [12, 9, 6, 3]) trade(etf, 'div', on(m, 18), null, 24.6 + (12 - m), { tax: 0 });
  trade(akt, 'kauf', on(9, 12), 20, 960, { fee: 100 }); trade(akt, 'div', on(5, 22), null, 34, { tax: 897 }); trade(akt, 'verkauf', on(2, 16), 6, 354, { fee: 100, tax: 0 });
  trade(btc, 'kauf', on(13, 3), .01, 600, { fee: 600 }); trade(btc, 'kauf', on(4, 9), .004, 312, { fee: 300 });
  for (let m = 13; m >= 0; m--) { const d = back(m), u = book(st, etf, d).units; if (u) etf.vals.push({ d, v: Math.round(u * price[14 - Math.min(14, m + 1)] * 100) }); }
  [58.4, 57.2, 60.5].forEach((p, i) => akt.vals.push({ d: back(2 - i), v: Math.round(book(st, akt, back(2 - i)).units * p * 100) })); [78200, 81600, 84900].forEach((p, i) => btc.vals.push({ d: back(2 - i), v: Math.round(book(st, btc, back(2 - i)).units * p * 100) }));
  /* Bargeld: am letzten Monatsende gezählt, seitdem einmal abgehoben, der Bäcker wird bar bezahlt. */
  const bar = uid(); st.assets.push({ id: bar, name: 'Bargeld', kind: 'bar', vals: [{ d: back(0), v: 4500, t: 1 }] });
  st.moves.push({ id: uid(), date: `${ym}-01`, amount: 6000, from: null, to: bar, note: '', c }); st.tx.forEach(t => { if (t.note === 'Café Lotte') t.acc = bar; });
  const y = today.slice(0, 4);
  st.tax.way = { km: 24, car: true, days: [1, 2, 3, 4, 5], ho: 1, off: 28, land: 'BW', from: '', until: '' };
  st.tax.trips = [{ id: uid(), name: 'Schulung in Mannheim', date: `${y}-01-19`, n: 2, multi: true, km: 110, long: true, other: 8900, back: 0 }];
  st.tax.years[y] = { ill: 4, pay: { month: true, n: 12, gross: 375000, lst: 45400, soli: 0, kist: 0, rv: null, kv: null, pv: null, av: null, extra: 0 } };
  return st;
}
if (typeof module !== 'undefined') module.exports = { ACCT, accountsOf, flowsOf, payWith, lastAcc, checkMoves, easter, bankOff, dueOn, payRec, startOf, LOOKS, OWNCAT, useCats, dueAmount, backSum, catsNow, alignBacks, buysFor, checkLent, lentOpen, pad, iso, toDate, daysBetween, norm, uid, onDay, CATS, INCOME, EXPENSE, FREQ, freshState, parseAmount, parseQuick, guessCat, advance, perMonth, postDue, upcoming, cancelBy, period, periodOf, summary, balanceNow, averages, detect, hints, forecast, goalInfo, goalAcc, checkBackup, demoState, shiftMonth, addDays, validIso };
