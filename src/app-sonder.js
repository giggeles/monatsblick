/* Oberfläche Sonderzahlungen, offene Erstattungen und verborgene Beträge. Die Regeln stehen in sonder.js. */
const mShort = ym => { const s = df({ month: 'short' })(ym + '-15'); return ym.slice(0, 4) === today().slice(0, 4) ? s : `${s} ${ym.slice(0, 4)}`; };
const span = (a, b) => !a && !b ? '' : !b || a === b ? mName(a || b) : !a ? `bis ${mName(b)}` : a.slice(0, 4) === b.slice(0, 4) ? `${df({ month: 'long' })(a + '-15')} bis ${mName(b)}` : `${mName(a)} bis ${mName(b)}`;
const nPay = n => n === 1 ? '1 Zahlung' : `${n} Zahlungen`;

/* ---- Beträge verbergen: ein Sichtschutz, keine Sperre ---- */
const eyeBtn = () => `<button class="ib" data-a="hide" aria-pressed="${HIDE}" aria-label="${HIDE ? 'Beträge zeigen' : 'Beträge verbergen'}">${ic(HIDE ? 'eyeoff' : 'eye')}</button>`;
const headBtns = () => `<div class="hbtn">${eyeBtn()}<button class="ib" data-a="settings" aria-label="Einstellungen">${ic('gear')}</button></div>`;
const hideStart = () => { HIDE = !!(S.settings.still || S.settings.stillStart); };
/* Dateien enthalten immer die echten Beträge. */
const real = fn => { const h = HIDE; HIDE = false; try { return fn(); } finally { HIDE = h; } };
/* Zurück in der App: wieder verbergen. Offene Eingaben bleiben, reine Anzeigen schließen sich, weil ihre Beträge schon dastehen. */
function hideAgain() { if (HIDE || !S.settings.stillStart || !S.settings.onboarded) return; HIDE = true; save(); if (D().open && !$('form', D())) close(); render(); }
const hideSettings = () => `<p class="sub">Mit dem Auge oben rechts machst du alle Beträge unkenntlich, zum Beispiel unterwegs oder wenn du die App jemandem zeigst. Das ist ein Sichtschutz, keine Sperre: Ein Tipp zeigt sie wieder.</p><label class="chk"><input type="checkbox" id="stillStart" ${S.settings.stillStart ? 'checked' : ''}><span class="t">Beim Öffnen immer verbergen</span></label>`;

/* ---- Felder im Blatt „Eintragen“ ---- */
const monthOpts = v => { const l = Array.from({ length: 26 }, (_, i) => shiftMonth(cur(), 1 - i)); if (v && !l.includes(v)) l.push(v); return `<option value="">offen</option>${l.map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${df({ month: 'long', year: 'numeric' })(m + '-15')}</option>`).join('')}`; };
const salaryOf = () => S.rec.find(r => r.cat === 'gehalt' && r.freq === 'm1' && !r.until);
function bonusFields() {
  if (!['new', 'tx'].includes(F.mode) || F.goal) return '';
  const b = F.bon || F.obj?.bonus, pay = F.mode === 'new' && salaryOf();
  return `<details id="bonD" hidden><summary><span id="bonSum">Sonderzahlung vom Arbeitgeber</span></summary>
  <label><span>Art</span><select name="bonk" data-sel="${b ? b.k : F.kind || (F.obj ? 'nein' : 'auto')}"></select></label><p class="sub" id="bonHint" style="margin-top:6px"></p>
  <div id="bonX"><div class="two"><label><span>Für die Zeit ab</span><select name="bfrom">${monthOpts(b?.from)}</select></label><label><span>bis</span><select name="bto">${monthOpts(b?.to)}</select></label></div><p class="calc" id="bonOut"></p>
  <label id="bonTax"><span>Versteuert</span><select name="btax">${Object.entries(BTAX).map(([k, t]) => `<option value="${k}" ${k === b?.tax ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <div id="bonG">${moneyIn('bgross', 'Brutto laut Abrechnung in €, freiwillig', b?.gross)}</div>
  ${pay ? `<label class="chk" id="bonPay"><input type="checkbox" name="bpay"><span class="t">Darin steckt auch mein normales Gehalt (${eur(pay.amount)})</span></label>` : ''}
  <label><span>Notiz</span><input name="memo" maxlength="200" autocomplete="off" value="${esc(b?.memo)}" placeholder="z. B. halbes Monatsgehalt laut Tarif"></label></div></details>`;
}
/* Erstattete Zahlungen zu dieser Art. Beim Ändern zählen die eigenen wieder als offen. */
const bonusPool = k => claimPool({ ...S, tx: S.tx.filter(t => t.id !== F.obj?.id) }, k, today(), F.claim);
function bonusPick(f, k) {
  if (!BONUS[k].back) return [];
  const old = F.obj?.bonus; if (old?.k === k && old.refs && !F.touched.bfrom && !F.touched.bto) return S.tx.filter(t => old.refs.includes(t.id));
  return claimIn(bonusPool(k), f.bfrom.value, f.bto.value);
}
const bonusNet = f => { const a = parseAmount(f.amount.value) || 0, r = f.bpay?.checked && !$('#bonPay').hidden ? salaryOf()?.amount || 0 : 0; return a - r; };
function bonusSync() {
  const d = $('#bonD'), f = $('#entry'); if (!d) return;
  d.hidden = !F.inc || !!f.freq?.value; F.bk = null; if (d.hidden) return;
  const s = f.bonk, cur = s.value || s.dataset.sel, g = guessBonus(f.note.value), T = f.date.value || today();
  s.innerHTML = `<option value="auto">${g ? `${BONUS[g].name}, erkannt` : 'keine Sonderzahlung'}</option>${g ? '<option value="nein">keine Sonderzahlung</option>' : ''}${Object.entries(BONUS).map(([k, b]) => `<option value="${k}">${b.name}</option>`).join('')}`;
  s.value = cur; if (s.selectedIndex < 0) s.value = 'auto'; delete s.dataset.sel;
  const k = F.bk = s.value === 'auto' ? g : s.value === 'nein' ? null : s.value;
  $('#bonSum').textContent = k ? BONUS[k].name : 'Sonderzahlung vom Arbeitgeber'; $('#bonX').hidden = !k; $('#bonHint').textContent = k ? BONUS[k].hint : '';
  if (!k) return;
  if (!F.bonOpen) { F.bonOpen = 1; d.open = true; }
  if (F.bonK !== k) { if (F.bonK || !(F.bon || F.obj?.bonus)) f.btax.value = BONUS[k].tax; F.bonK = k; if (!F.touched.cat) setCat(bonusCat(k)); }
  const way = BONUS[k].tax === 'weg', tax = way ? f.btax.value : BONUS[k].tax, a = parseAmount(f.amount.value) || 0, y = T.slice(0, 4);
  $('#bonTax').hidden = !way; $('#bonG').hidden = tax !== 'lohn'; if (way && tax !== 'weg') $('#bonHint').textContent = tax === 'lohn' ? 'Zählt wie Gehalt und steckt im Brutto deiner Abrechnung.' : 'Hat keine Folgen für deine Steuererklärung.';
  if ($('#bonPay')) $('#bonPay').hidden = tax !== 'lohn' || a <= salaryOf().amount;
  if (tax === 'lohn') { const net = bonusNet(f), est = net > 0 ? bonusGross(S, y, net, bonusYear({ ...S, tx: S.tx.filter(t => t.id !== F.obj?.id && t.date <= T) }, y).gross) : null; f.bgross.placeholder = est ? `geschätzt ${shy(Math.round(est / 100) * 100)}` : 'sonst schätzt die App es'; }
  /* Der Zeitraum folgt dem Betrag, bis man ihn selbst ändert. */
  if (BONUS[k].back && !F.touched.bfrom && !F.touched.bto && !F.obj?.bonus?.refs && !F.bon) { const p = bonusPool(k), l = p.items.length ? claimFit(p, a) : []; f.bfrom.value = l[0]?.date.slice(0, 7) || ''; f.bto.value = l.at(-1)?.date.slice(0, 7) || ''; }
  const l = bonusPick(f, k), sum = -l.reduce((x, t) => x + t.amount, 0), out = $('#bonOut'); out.hidden = !l.length;
  out.innerHTML = l.length ? `Deckt ${nPay(l.length)}, zusammen <b>${eur(sum)}</b>.${a && a !== sum ? ` Du bekommst ${eur(Math.abs(sum - a))} ${a < sum ? 'weniger' : 'mehr'}.` : ''}` : '';
}
/* Zusatz für die Buchung oder null. amount ist der Teil ohne das normale Gehalt. */
function readBonus(f, amount) {
  const k = $('#bonD') && !$('#bonD').hidden ? F.bk : null; if (!k) return null;
  const tax = BONUS[k].tax === 'weg' ? f.btax.value : BONUS[k].tax, net = bonusNet(f), gross = tax === 'lohn' ? readAmt(f.bgross.value) : null, memo = f.memo.value.trim(); let from = f.bfrom.value, to = f.bto.value; if (from && to && from > to) [from, to] = [to, from];
  if (Number.isNaN(gross)) return { err: 'Prüfe das Brutto, zum Beispiel 1.500.' }; if (gross && gross < net) return { err: 'Das Brutto kann nicht kleiner sein als der Betrag auf deinem Konto.' };
  const refs = bonusPick(f, k).map(t => t.id);
  return { amount: net, cut: amount - net, bonus: { k, tax, ...(gross ? { gross } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}), ...(memo ? { memo } : {}), ...(refs.length ? { refs } : {}) } };
}
/* Was beim Sperren mitten in der Eingabe erhalten bleibt. */
const bonusDraft = f => F.bk ? { k: F.bk, tax: f.btax.value, gross: parseAmount(f.bgross.value), from: f.bfrom.value, to: f.bto.value, memo: f.memo.value } : null;
/* Wer eine Erstattung einträgt, bekommt diese Ausgabe offenbar erstattet. Die App merkt sich das. */
const learnBack = b => { for (const id of b?.refs || []) { const n = norm(S.tx.find(t => t.id === id)?.note); if (isTicket(n)) S.backs[n] ??= true; } };

/* ---- Übersicht: vom Arbeitgeber und von anderen ---- */
function claimBlock() {
  const l = claims(S, today()), o = lentOpen(S); if (!l.length && !o.length) return '';
  return sec('Bekommst du noch', `<ul class="list">${o.map(c => `<li><button class="row" data-a="lent" data-v="${esc(c.key)}">${tile('people')}<span class="m"><b>${esc(c.who)}</b><small>${c.items.length === 1 ? `${esc(c.items[0].note || CATS[c.items[0].cat])}, ${dShort(c.items[0].date)}` : `${c.items.length} mal ausgelegt`}</small></span>${signed(c.sum)}</button></li>`).join('')}${l.map(c => `<li><button class="row" data-a="claim" data-v="${esc(c.key)}">${tile(c.k === 'ticket' ? 'mobil' : 'einnahme')}<span class="m"><b>${esc(c.name)}</b><small>${nPay(c.items.length)}${c.items.length > 1 ? ` seit ${mName(c.from)}` : ` vom ${dShort(c.items[0].date)}`}${c.next && !c.late ? `, kommt etwa im ${mName(c.next)}` : ''}</small></span>${signed(c.expect)}</button></li>`).join('')}</ul>`, `<span class="sub">${eur(sumBy(l, c => c.expect) + sumBy(o, c => c.sum))}</span>`);
}
function claimSheet(key) {
  const c = claims(S, today()).find(c => c.key === key); if (!c) return close();
  F = { claimKey: key };
  sheet(esc(c.name), `<p class="sub">${nPay(c.items.length)}, zusammen ${eur(c.sum)}.${c.expect !== c.sum ? ` Beim letzten Mal kam nur ein Teil, deshalb rechnet die App mit ${eur(c.expect)}.` : ''}${c.next ? ` Nach dem Abstand vom letzten Mal kommt das Geld etwa im ${mName(c.next)}.` : ''} In „Noch frei“ zählt es erst, wenn es da ist.</p><button class="btn" data-a="claim-in">Ist angekommen</button>
  <section><div class="hd"><h2>Offene Zahlungen</h2></div><ul class="list">${c.items.map(t => `<li class="pair"><button class="row" data-a="edit-tx" data-v="${t.id}"><span class="m"><b>${dLong(t.date)}</b></span><span class="a">${eur(-t.amount)}</span></button><button class="link" data-a="claim-drop" data-v="${t.id}" aria-label="Zahlung vom ${dLong(t.date)} wird nicht erstattet">Zählt nicht</button></li>`).join('')}</ul></section>
  <button class="btn sec" data-a="back-set" data-v="${esc(key)}">Wird nicht mehr erstattet</button>`);
}
function bonusHints(h) {
  const T = today(), now = T.slice(0, 7), l = [];
  for (const { key, name } of backAsk(S).slice(0, 1)) l.push(`<div class="hint"><div class="m">${tile('mobil')}<p>Bekommst du <b>${esc(name)}</b> vom Arbeitgeber erstattet? Dann zählt die App mit, wie viel noch offen ist.</p></div><div class="acts"><button class="do" data-a="back-set" data-v="${esc(key)}" data-k="1">Ja</button><button class="do" data-a="back-set" data-v="${esc(key)}">Nein</button></div></div>`);
  for (const c of claims(S, T)) { const id = `offen:${c.key}:${now}`; if (c.late && !S.dismissed[id]) l.push(h(id, tile('mobil', 'rot'), `Die Erstattung für <b>${esc(c.name)}</b> ist überfällig. Offen sind <b>${eur(c.expect)}</b> seit ${mName(c.from)}.`, `<button class="do" data-a="claim" data-v="${esc(c.key)}">Ansehen</button>`)); }
  for (const x of bonusNext(S, T)) { const id = `bonus:${x.k}:${x.ym}`; if (x.ym <= now && (x.ym < now || T.slice(8) >= x.last.slice(8)) && !S.dismissed[id]) l.push(h(id, tile('gehalt'), `<b>${esc(x.name)}</b> war im ${mName(x.ym)} zu erwarten. Ist das Geld da?`, `<button class="do" data-a="bonus-new" data-v="${x.k}">Eintragen</button>`)); }
  const t = S.tx.filter(t => t.bonus?.tax === 'lohn' && t.amount >= 10000 && t.date <= T && daysBetween(t.date, T) <= 10 && !S.dismissed['spar:' + t.id]).pop();
  if (t) l.push(h('spar:' + t.id, tile('sparen'), `<b>${esc(t.note || BONUS[t.bonus.k].name)}</b> ist da: ${eur(t.amount)}. Willst du einen Teil zurücklegen?`, S.goals.length ? S.goals.slice(0, 2).map(g => `<button class="do" data-a="bonus-save" data-v="${g.id}">${esc(g.name)}</button>`).join('') : '<button class="do" data-a="goal">Sparziel anlegen</button>'));
  return l;
}

/* ---- Gehalt: alle Sonderzahlungen mit Zeitraum und Notiz ---- */
function bonusBlock() {
  const T = today(), y = T.slice(0, 4), l = S.tx.filter(t => t.bonus && t.date <= T).sort((a, b) => a.date < b.date ? 1 : -1), next = bonusNext(S, T).filter(x => x.ym >= T.slice(0, 7) && monthGap(T, x.ym) <= 6), sum = l.filter(t => t.date.slice(0, 4) === y).reduce((a, t) => a + t.amount, 0);
  const row = t => `<li><button class="row" data-a="edit-tx" data-v="${t.id}">${tile(BONUS[t.bonus.k].tax === 'weg' ? 'mobil' : 'gehalt')}<span class="m"><b>${esc(t.note || BONUS[t.bonus.k].name)}</b><small>${[dShort(t.date) + (t.date.slice(0, 4) === y ? '' : ` ${t.date.slice(0, 4)}`), span(t.bonus.from, t.bonus.to) && `für ${span(t.bonus.from, t.bonus.to)}`].filter(Boolean).join(', ')}${t.bonus.memo ? `<br>${esc(t.bonus.memo)}` : ''}</small></span>${signed(t.amount)}</button></li>`;
  return `<section><div class="hd"><h2>Sonderzahlungen</h2>${sum ? `<span class="sub">${eur(sum)} in ${y}</span>` : ''}</div>${l.length || next.length ? `<ul class="list">${next.map(x => `<li><button class="row" data-a="bonus-new" data-v="${x.k}">${tile('gehalt')}<span class="m"><b>${esc(x.name)}</b><small>erwartet im ${mName(x.ym)}, zählt noch nicht mit</small></span><span class="a sub">etwa ${eur0(x.amount)}</span></button></li>`).join('')}${l.slice(0, 12).map(row).join('')}</ul>` : '<p class="sub">Weihnachtsgeld, Bonus, Fahrtkosten oder Erstattungen. Die App merkt sich, wofür das Geld war, und rechnet es in der Steuer mit.</p>'}
  <div class="chips wrap">${Object.entries(BONUS).map(([k, b]) => `<button data-a="bonus-new" data-v="${k}">${b.name}</button>`).join('')}</div></section>`;
}
const backNote = t => !(t.amount < 0 && isBack(S, t)) ? '' : S.tx.some(x => x.bonus?.refs?.includes(t.id)) ? ', erstattet' : ', wird erstattet';
const newBonus = (k, o) => entry({ inc: true, cat: bonusCat(k), note: k === 'sonst' ? '' : BONUS[k].name, kind: k, filled: true, touched: { inc: 1 }, ...o });

const A_SONDER = {
  hide: () => { HIDE = !HIDE; save(); render(); },
  claim: claimSheet,
  'claim-in': () => { const c = claims(S, today()).find(c => c.key === F.claimKey); newBonus(c.k, { note: `Erstattung ${c.name}`, amount: c.expect, claim: c.key }); },
  'claim-drop': v => { const key = F.claimKey; change('Zählt nicht mehr mit', () => { S.tx.find(t => t.id === v).back = false; }); claimSheet(key); },
  'back-set': (v, b) => { const yes = !!b.dataset.k; if (D().open) close(); change(yes ? 'Die App zählt ab jetzt mit' : 'Gemerkt', () => { S.backs[v] = yes; if (!yes) for (const t of S.tx) if (norm(t.note) === v && t.back) delete t.back; }); },
  'bonus-new': v => { newBonus(v); $('#entry').amount.focus(); },
  'bonus-save': v => { const g = S.goals.find(g => g.id === v); entry({ goal: g.id, note: g.name }); $('#entry').amount.focus(); }
};
