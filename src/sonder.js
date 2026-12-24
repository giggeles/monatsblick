/* Sonderzahlungen vom Arbeitgeber und offene Erstattungen. Ohne Oberfläche.
   Eine Sonderzahlung ist eine normale Einnahme mit dem Zusatz bonus: { k, tax, gross, from, to, memo, refs }.
   tax: lohn = normal versteuert, weg = steuerfrei oder pauschal und mindert den Arbeitsweg, frei = ohne Folgen für die Steuer.
   refs: Kennungen der Ausgaben, die damit erstattet sind. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'));
const BONUS = {
  weihnacht: { name: 'Weihnachtsgeld', tax: 'lohn', gap: 12, words: ['weihnachtsgeld', 'weihnachtsgratifikation', 'jahressonderzahlung', '13. gehalt', '13. monatsgehalt', 'dreizehntes gehalt'], hint: 'Wird voll versteuert, deshalb kommt weniger an als bei deinem normalen Gehalt. In der Steuererklärung gleicht sich das oft aus.' },
  urlaub: { name: 'Urlaubsgeld', tax: 'lohn', gap: 12, words: ['urlaubsgeld'], hint: 'Wird wie Gehalt versteuert.' },
  praemie: { name: 'Bonus oder Prämie', tax: 'lohn', words: ['bonus', 'bonuszahlung', 'prämie', 'jahresprämie', 'leistungsprämie', 'erfolgsprämie', 'tantieme', 'gewinnbeteiligung', 'erfolgsbeteiligung', 'provision'], hint: 'Wird wie Gehalt versteuert.' },
  nach: { name: 'Lohn-Nachzahlung', tax: 'lohn', words: ['gehaltsnachzahlung', 'lohnnachzahlung', 'tarifnachzahlung'], hint: 'Zählt in dem Jahr, in dem sie ankommt.' },
  fahrt: { name: 'Fahrtkostenzuschuss', tax: 'weg', words: ['fahrtkostenzuschuss', 'fahrkostenzuschuss', 'fahrtkostenerstattung', 'fahrgeld', 'fahrtgeld'], hint: 'Meist versteuert der Arbeitgeber ihn pauschal. Dann sinkt dafür deine Entfernungspauschale.' },
  ticket: { name: 'Ticket-Erstattung', tax: 'weg', back: true, words: ['deutschlandticket', 'deutschland-ticket', 'd-ticket', 'jobticket', 'monatskarte', 'ticketerstattung', 'ticket-erstattung', 'ticket erstattung', 'erstattung ticket', 'ticketzuschuss', 'zuschuss ticket'], hint: 'Der Zuschuss zum Deutschlandticket ist meist steuerfrei. Dafür sinkt deine Entfernungspauschale.' },
  auslage: { name: 'Auslagen erstattet', tax: 'frei', back: true, words: ['auslagen', 'reisekosten', 'reisekostenerstattung', 'spesen'], hint: 'Kein Lohn. Zählt nicht für die Steuer.' },
  sonst: { name: 'Andere Sonderzahlung', tax: 'lohn', words: ['sonderzahlung', 'einmalzahlung'], hint: 'Wird wie Gehalt versteuert.' }
};
const BTAX = { weg: 'steuerfrei oder pauschal versteuert', lohn: 'normal versteuert', frei: 'pauschal mit 25 Prozent versteuert' };
/* Lange Wörter auch als Wortteil, kurze nur allein, damit „Versicherungsprämie“ kein Bonus wird. */
function guessBonus(note) {
  const n = ' ' + norm(note) + ' '; let best = null, len = 0;
  for (const [k, b] of Object.entries(BONUS)) for (const w of b.words) if (w.length > len && (n.includes(' ' + w + ' ') || (w.length >= 11 && n.includes(w)))) { best = k; len = w.length; }
  return best;
}
/* Klingt der Text von allein nach Geld vom Arbeitgeber? „Deutschlandticket“ ist meist die Ausgabe, erst „Erstattung Deutschlandticket“ die Einnahme. */
function bonusIncome(note) {
  const k = guessBonus(note); if (!k) return null;
  return !BONUS[k].back || /erstatt|zuschuss|zurück|rückzahl/.test(norm(note)) ? k : null;
}
const bonusCat = k => BONUS[k].tax === 'lohn' ? 'gehalt' : 'einnahme';

/* ---- Offene Erstattungen ---- */
const isTicket = note => /deutschland-?ticket|(^| )d-ticket|jobticket|monatskarte/.test(norm(note));
/* back an der Buchung geht vor, sonst gilt die gemerkte Antwort für diesen Namen. */
const isBack = (state, t) => t.back ?? state.backs[norm(t.note)] ?? false;
function claims(state, today) {
  const done = new Set(state.tx.flatMap(t => t.bonus?.refs || [])), g = {};
  for (const t of state.tx) if (t.amount < 0 && t.date <= today && !done.has(t.id) && isBack(state, t)) { const k = norm(t.note), o = g[k] ||= { key: k, name: t.note, k: isTicket(t.note) || taxOf(state, t)?.k === 'oepnv' ? 'ticket' : 'auslage', items: [], sum: 0 }; o.items.push(t); o.sum -= t.amount; }
  return Object.values(g).map(o => {
    o.items.sort((a, b) => a.date < b.date ? -1 : 1); o.from = o.items[0].date.slice(0, 7); o.to = o.items.at(-1).date.slice(0, 7);
    /* Erstattet der Arbeitgeber nur einen Teil, gilt der Anteil vom letzten Mal. */
    const last = state.tx.filter(t => t.bonus?.refs?.length && t.bonus.refs.some(id => norm(state.tx.find(x => x.id === id)?.note) === o.key)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    const paid = last ? -last.bonus.refs.reduce((a, id) => a + (state.tx.find(x => x.id === id)?.amount || 0), 0) : 0, share = paid ? last.amount / paid : 1;
    o.expect = share < .98 ? Math.round(o.sum * share) : o.sum;
    /* So lange hat es beim letzten Mal gedauert, vom ältesten bezahlten Monat bis zum Geld. */
    const first = last && state.tx.filter(t => last.bonus.refs.includes(t.id)).map(t => t.date).sort()[0], now = today.slice(0, 7);
    o.next = first ? shiftMonth(o.from, monthGap(first, last.date)) : null; o.late = o.next ? monthGap(o.next, now) > 0 : monthGap(o.from, now) >= 8;
    return o;
  }).sort((a, b) => b.sum - a.sum);
}
/* Welche Zahlungen deckt der Betrag? Passt er genau auf die ältesten, sind es diese, sonst alle offenen. */
function claimFit(c, amount) {
  let s = 0; for (let i = 0; i < c.items.length; i++) { s -= c.items[i].amount; if (s === amount) return c.items.slice(0, i + 1); }
  return c.items;
}
/* Ausgaben, die zu einer Erstattung dieser Art passen. Tickets zählen auch ohne vorherige Antwort. */
function claimPool(state, k, today, key) {
  const backs = { ...state.backs }; if (k === 'ticket') for (const t of state.tx) if (t.amount < 0 && isTicket(t.note)) backs[norm(t.note)] ??= true;
  return { items: claims({ ...state, backs }, today).filter(c => key ? c.key === key : c.k === k).flatMap(c => c.items).sort((a, b) => a.date < b.date ? -1 : 1) };
}
/* Tickets, bei denen noch offen ist, ob der Arbeitgeber sie erstattet. */
const backAsk = state => [...new Map([...state.rec.filter(r => !r.until && r.amount < 0).map(r => r.name), ...state.tx.filter(t => t.amount < 0 && t.back == null).map(t => t.note)].filter(isTicket).map(n => [norm(n), n]))].filter(([k]) => !Object.hasOwn(state.backs, k)).map(([key, name]) => ({ key, name }));
const claimIn = (c, from, to) => c.items.filter(t => (!from || t.date.slice(0, 7) >= from) && (!to || t.date.slice(0, 7) <= to));

/* ---- Was erfahrungsgemäß wiederkommt ---- */
const monthGap = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7);
function bonusNext(state, today) {
  const by = {}, now = today.slice(0, 7);
  for (const t of state.tx) if (t.bonus && !BONUS[t.bonus.k].back && t.date <= today) (by[t.bonus.k] ||= []).push(t);
  return Object.entries(by).map(([k, l]) => {
    l.sort((a, b) => a.date < b.date ? 1 : -1); const [a, b] = l, gap = b && monthGap(b.date, a.date) > 0 ? monthGap(b.date, a.date) : BONUS[k].gap;
    if (!gap || gap > 13) return null;
    return { k, name: a.note || BONUS[k].name, ym: shiftMonth(a.date.slice(0, 7), gap), amount: a.amount, last: a.date };
  }).filter(x => x && monthGap(now, x.ym) >= -2).sort((a, b) => a.ym < b.ym ? -1 : 1);
}

/* ---- Steuer ---- */
/* Lohnsteuer eines Jahres nach Tarif, nur mit Pauschbeträgen und Vorsorge. Zwei Aufrufe ergeben die Steuer auf eine Einmalzahlung. */
function yearDeduct(gross, p, kist, land) {
  const [b0, b1] = p.bbg.map(b => b * 12), rv = Math.min(gross, b0) * p.sv.rv, av = Math.min(gross, b0) * p.sv.av, kv = Math.min(gross, b1) * p.sv.kv, pv = Math.min(gross, b1) * p.sv.pv;
  const lst = incomeTax(Math.max(0, gross - p.wk - FLAT.sa - rv - kv * .96 - pv) / 100, p) * 100, soli = soliOf(lst, p);
  return { lst, soli, kist: kist ? Math.floor(lst * (['BW', 'BY'].includes(land) ? .08 : .09)) : 0, sv: Math.round(rv + av + kv + pv) };
}
function bonusCut(base, extra, p, kist, land) { const a = yearDeduct(base, p, kist, land), b = yearDeduct(base + extra, p, kist, land), o = {}; for (const k in a) o[k] = b[k] - a[k]; return { ...o, net: extra - o.lst - o.soli - o.kist - o.sv }; }
const payBase = l => l?.month && l.gross ? Math.round(l.gross * (l.n || 12)) : 0;
/* Brutto aus dem, was auf dem Konto ankam. Geht nur mit eingetragenem Lohn. */
function bonusGross(state, year, net, before = 0) {
  const l = state.tax.years[year]?.pay, base = payBase(l) + before; if (!payBase(l)) return null;
  const p = taxParams(year), f = g => bonusCut(base, g, p, l.kist, (state.tax.years[year]?.way || state.tax.way)?.land).net; let lo = net, hi = net * 4;
  for (let i = 0; i < 40 && hi - lo > 1; i++) { const m = Math.round((lo + hi) / 2); if (f(m) < net) lo = m; else hi = m; }
  return hi;
}
/* Alle Sonderzahlungen eines Steuerjahres. Es zählt das Jahr, in dem das Geld ankommt. */
function bonusYear(state, year) {
  const r = { list: [], gross: 0, way: 0, est: false, open: false };
  for (const t of state.tx.filter(t => t.bonus && t.date.slice(0, 4) === String(year)).sort((a, b) => a.date < b.date ? -1 : 1)) {
    const x = { t, gross: null, est: false };
    if (t.bonus.tax === 'lohn') { x.gross = t.bonus.gross || bonusGross(state, year, t.amount, r.gross); x.est = !t.bonus.gross; if (x.gross) r.gross += x.gross; else r.open = true; if (x.est && x.gross) r.est = true; }
    if (t.bonus.tax === 'weg') r.way += t.amount;
    r.list.push(x);
  }
  return r;
}

const checkTxBonus = t => { const b = t.bonus, ym = v => v == null || /^\d{4}-\d\d$/.test(v); return (t.back == null || typeof t.back === 'boolean') && (!b || (Object.hasOwn(BONUS, b.k) && Object.hasOwn(BTAX, b.tax) && t.amount > 0 && (b.gross == null || (Number.isSafeInteger(b.gross) && b.gross > 0)) && ym(b.from) && ym(b.to) && (b.memo == null || typeof b.memo === 'string') && (b.refs == null || (Array.isArray(b.refs) && b.refs.every(x => /^[a-z0-9]+$/i.test(x)))))); };
if (typeof module !== 'undefined') { module.exports = { BONUS, BTAX, guessBonus, bonusIncome, bonusCat, isTicket, isBack, backAsk, claims, claimFit, claimPool, claimIn, monthGap, bonusNext, bonusCut, bonusGross, bonusYear, checkTxBonus, payBase }; Object.assign(globalThis, module.exports); }
