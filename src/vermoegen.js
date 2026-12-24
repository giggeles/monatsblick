/* Vermögen: alle Werte zu jedem Datum. Ohne Oberfläche. Schulden werden als positiver Betrag gespeichert und abgezogen. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./depot.js'));
const KIND = { giro: 'Girokonto', tag: 'Tagesgeld und Festgeld', depot: 'Depot und Fonds', krypto: 'Krypto', rente: 'Altersvorsorge', bar: 'Bargeld', immo: 'Immobilie', sach: 'Auto und Sachwerte', leih: 'Verliehenes Geld', ziel: 'Sparziele', schuld: 'Schulden' };
const OWNKINDS = Object.keys(KIND).filter(k => k !== 'ziel');

/* Kontostand an einem beliebigen Tag, auch rückwärts gerechnet. */
function balanceAt(state, date) {
  const b = state.settings.balance; if (!b) return null;
  const after = t => t.date > b.date || (t.date === b.date && t.c > b.ts);
  return flowsOf(state).reduce((a, t) => after(t) ? (t.date <= date ? a + t.amount : a) : t.date > date ? a - t.amount : a, b.amount);
}
/* Kontostand Woche für Woche, bis zu zwölf Monate zurück und nur so weit, wie es Buchungen gibt. */
function balanceLine(state, today, days = 365) {
  if (!state.settings.balance) return []; const first = state.tx.reduce((m, t) => !t.acc && t.date < m ? t.date : m, today), from = addDays(today, -days), out = [];
  for (let d = first > from ? first : from; d < today; d = addDays(d, 7)) out.push({ d, v: balanceAt(state, d) });
  return out.length > 3 ? out : [];
}
/* Zahlungen, die einen Posten automatisch wachsen oder schrumpfen lassen (Sparplan, Kreditrate). */
const feedTx = (state, a, from, to) => a.feed ? state.tx.filter(t => (t.rid === a.feed || t.goal === a.feed) && t.date > from && t.date <= to).sort((x, y) => x.date < y.date ? -1 : 1) : [];
function assetValue(state, a, date) {
  const last = a.vals.filter(v => v.d <= date).sort((x, y) => x.d < y.d ? -1 : 1).pop();
  if (a.gone && date >= a.gone) return null;
  /* Mit eingetragenen Käufen zählt Stück mal Kurs, siehe depot.js. */
  if (state.trades?.length && hasUnits(state, a) && date >= tradesOf(state, a.id).find(t => t.n).d) { const u = unitValue(state, a, date); return u.n || u.wait ? u.v + u.wait : null; }
  if (!last) return null;
  let v = last.v;
  for (const t of feedTx(state, a, last.d, date)) v = a.kind === 'schuld' ? Math.max(0, Math.round(v * (1 + (a.rate || 0) / 1200)) + t.amount) : v - t.amount;
  /* Konten und Bargeld rechnen mit allem weiter, was nach dem letzten Abgleich darüber lief. */
  if (ACCT.includes(a.kind)) for (const t of flowsOf(state, a.id)) if (t.date <= date && (t.date > last.d || (t.date === last.d && t.c > (last.t || 0)))) v += t.amount;
  return a.kind === 'schuld' ? -v : v;
}
/* Alle Posten eines Tages. Kontostand und Sparziele kommen von selbst dazu. */
function wealthAt(state, date) {
  const out = [], b = balanceAt(state, date), first = state.tx.reduce((m, t) => t.date < m ? t.date : m, state.settings.balance?.date || '9999');
  if (b !== null && date >= first) out.push({ id: 'konto', name: 'Girokonto', kind: 'giro', v: b, auto: true });
  for (const g of state.goals) if (!state.assets.some(a => a.feed === g.id) && !goalAcc(state, g)) { const v = goalInfo(state, g, date).saved; if (v) out.push({ id: g.id, name: g.name, kind: 'ziel', v, auto: true }); }
  for (const a of state.assets) { const v = assetValue(state, a, date); if (v !== null) out.push({ id: a.id, name: a.name, kind: a.kind, v, a }); }
  return out;
}
const total = l => l.reduce((a, x) => a + x.v, 0);
/* Veränderung ohne Posten, die erst später eingetragen wurden. Sonst sähe ein neu erfasstes Depot wie Gewinn aus. */
function wealthChange(state, from, to) {
  const a = wealthAt(state, from), b = wealthAt(state, to), ids = new Set(a.map(x => x.id));
  /* Geld, das auf ein neu angelegtes Konto umgebucht wurde, ist nicht weg. */
  const has = k => ids.has(k || 'konto'), moved = (state.moves || []).reduce((s, m) => m.date > from && m.date <= to ? s + (has(m.from) && !has(m.to) ? m.amount : has(m.to) && !has(m.from) ? -m.amount : 0) : s, 0);
  return a.length ? total(b.filter(x => ids.has(x.id))) - total(a.filter(x => b.some(y => y.id === x.id))) + moved : null;
}
function wealthHistory(state, today, months = 12) {
  const firsts = [...state.assets.flatMap(a => a.vals.map(v => v.d)), ...state.tx.map(t => t.date), ...(state.settings.balance ? [state.settings.balance.date] : [])].sort()[0];
  if (!firsts) return [];
  const out = [];
  for (let i = months; i >= 1; i--) { const ym = shiftMonth(today.slice(0, 7), -i), d = addDays(`${shiftMonth(ym, 1)}-01`, -1); if (d >= firsts) out.push({ d, v: total(wealthAt(state, d)) }); }
  out.push({ d: today, v: total(wealthAt(state, today)) });
  return out;
}
const staleAssets = (state, today) => state.assets.filter(a => !a.gone && ['depot', 'krypto', 'tag', 'rente', 'giro', 'bar'].includes(a.kind) && daysBetween(a.vals.reduce((m, v) => v.d > m ? v.d : m, '2000-01-01'), today) > 31);
/* Gewinn eines Depots: heutiger Wert minus alles, was eingezahlt wurde. */
function assetGain(state, a, date) {
  if (state.trades?.length && hasUnits(state, a)) return gainOf(state, a, date).open;
  if (!a.paid) return null; const v = assetValue(state, a, date); if (v === null) return null;
  return v - a.paid.v + feedTx(state, a, a.paid.d, date).reduce((s, t) => s + t.amount, 0);
}
function checkAssets(l, fail) {
  if (l == null) return [];
  if (!Array.isArray(l)) fail();
  for (const a of l) if (!/^[a-z0-9]+$/i.test(a.id) || typeof a.name !== 'string' || !OWNKINDS.includes(a.kind) || !Array.isArray(a.vals) || !a.vals.length || !a.vals.every(v => validIso(v.d) && Number.isSafeInteger(v.v) && (v.t == null || Number.isSafeInteger(v.t))) || (a.gone && !validIso(a.gone)) || (a.feed && !/^[a-z0-9]+$/i.test(a.feed)) || (a.qty != null && !(Number.isFinite(a.qty) && a.qty >= 0)) || (a.rate != null && !(Number.isFinite(a.rate) && a.rate >= 0 && a.rate < 100)) || (a.paid && (!validIso(a.paid.d) || !Number.isSafeInteger(a.paid.v))) || (a.art != null && !Object.hasOwn(ART, a.art)) || ['bank', 'isin'].some(k => a[k] != null && (typeof a[k] !== 'string' || a[k].length > 60))) fail();
  return l;
}
if (typeof module !== 'undefined') { module.exports = { KIND, total, balanceAt, balanceLine, assetValue, wealthAt, wealthChange, wealthHistory, staleAssets, assetGain, checkAssets }; Object.assign(globalThis, module.exports); }
