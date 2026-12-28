/* Blatt „Eintragen“. Eine neue Buchung ist eine Zeile in der Rechnung (newForm). Zum Ändern, für Fixkosten und für die Steuer gibt es das längere Formular darunter. */
let F = null;
const catOpts = (inc, v) => (inc ? INCOME : EXPENSE).map(c => `<option value="${c}" ${c === v ? 'selected' : ''}>${esc(CATS[c])}</option>`).join('');
/* mode: new = neue Buchung, tx = Buchung ändern, rec = Fixkosten anlegen oder ändern, extra = nur für die Steuer */
function entry(o) {
  F = { mode: 'new', inc: false, note: '', amount: null, cat: '', date: today(), freq: '', touched: {}, ...o };
  const e = F.obj, rec = F.mode === 'rec', extra = F.mode === 'extra', fresh = F.mode === 'new', r = F.mode === 'tx' && e.rid && S.rec.find(x => x.id === e.rid); F.quick = fresh && !F.goal && !F.filled;
  /* Eine Rückzahlung steht mit Plus in einer Ausgabenkategorie und senkt deine Ausgaben. */
  F.ref = F.mode === 'tx' && e.amount > 0 && !INCOME.includes(e.cat); F.tops = topCats();
  if (F.quick) {
    F.dock = 'pad'; F.fresh = F.amount ? 1 : 0; sheet('Eintragen', newForm(), `<button type="button" class="link" data-a="close">Abbrechen</button><button type="button" class="link" data-a="scan">${ic('cam')}<span>Einlesen</span></button>`, true);
    drawCats(); suggest(''); extToggle(); taxSync(); drawDocs(); if (!TOUCH) { dock('cat'); $('#entry').amount.focus(); } return effect();
  }
  const cat0 = F.cat || (F.inc ? 'gehalt' : 'sonst');
  sheet({ new: F.goal ? 'Einzahlen' : 'Eintragen', extra: 'Nur für die Steuer', tx: 'Buchung', rec: e ? 'Fixkosten ändern' : 'Fixkosten anlegen' }[F.mode], `<form id="entry" class="f" novalidate>
  ${F.lead ? `<div class="calc">${F.lead}</div>` : ''}${extra ? '<p class="sub">Zählt für die Steuer, aber nicht als Ausgabe in deinem Monat.</p>' : ''}
  <label class="bigamt"><input class="amt" name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-label="Betrag in Euro" value="${F.amount ? plain(F.amount) : ''}"><span aria-hidden="true">€</span></label>
  ${F.goal || extra || rec ? '' : '<p class="eff" id="eff" aria-live="polite"></p>'}${payScan()}${e && canBack(e) ? gotBack(e) : ''}
  ${F.goal || extra ? '' : `<label id="catLab">Kategorie</label><input type="hidden" name="cat" value="${cat0}"><div class="cats" id="cats" role="group" aria-labelledby="catLab"></div><div id="catNew"></div>`}
  <label><span>${rec ? 'Name' : 'Wofür'}</span><input name="note" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" maxlength="80" value="${esc(F.note)}"></label>
  <div class="${F.goal || r || extra ? '' : 'two'}"><label><span>${rec ? 'Nächste Zahlung' : 'Datum'}</span><input name="date" type="date" value="${F.date}"></label>${F.goal || r || extra ? '' : `<label><span>Wie oft</span><select name="freq">${rec ? '' : '<option value="">einmal</option>'}${Object.entries(FREQ).map(([k, t]) => `<option value="${k}" ${k === F.freq ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}</div>
  ${accField()}
  ${rec ? `<div id="extInc">${wdField()}</div>${e && !e.until ? `<details ${e.once ? 'open' : ''}><summary>Nur beim nächsten Mal anders</summary>${moneyIn('once', 'Einmaliger Betrag in €', e.once && Math.abs(e.once.a), 'wie immer')}<p class="sub gap">Gilt nur für die nächste Zahlung. Danach läuft es mit dem normalen Betrag weiter.</p></details>` : ''}<details id="ext" ${e?.end ? 'open' : ''}><summary>Laufzeit und Kündigung</summary><div class="two"><label><span>Laufzeit bis</span><input name="end" type="date" value="${e?.end || ''}"></label><label><span>Kündigungsfrist</span><select name="notice">${[0, 1, 2, 3, 6].map(m => `<option value="${m}" ${m === (e?.notice ?? 1) ? 'selected' : ''}>${m ? m + (m === 1 ? ' Monat' : ' Monate') : 'keine'}</option>`).join('')}</select></label></div>
  <label><span>Verlängert sich danach um</span><select name="renew">${[[0, 'gar nicht oder unbekannt'], [1, '1 Monat'], [12, '1 Jahr'], [24, '2 Jahre']].map(([v, t]) => `<option value="${v}" ${v === (e?.renew || 0) ? 'selected' : ''}>${t}</option>`).join('')}</select></label><p class="sub gap">Die App erinnert dich 45 Tage vor dem letzten Kündigungstag auf der Übersicht.</p></details>` : ''}
  ${r ? `<label class="chk gap"><input type="checkbox" name="carry"><span class="t">Betrag auch für künftige Zahlungen</span></label><button type="button" class="link" data-a="edit-rec" data-v="${r.id}">Fixkosten „${esc(r.name)}“ öffnen</button>` : ''}
  ${bonusFields()}${F.goal ? '' : moreFields()}<div id="same"></div>${ERR}<button class="btn">Speichern</button>${F.scan && SC?.n > 1 ? '<button type="button" class="btn sec" data-a="scan-skip">Überspringen</button>' : ''}
  ${rec && e && !e.until && !F.inc && e.cat !== 'sparen' ? '<button type="button" class="btn sec" data-a="cancel">Kündigung schreiben</button>' : ''}${rec && e ? (e.until ? '<button type="button" class="btn sec" data-a="resume">Läuft doch weiter</button>' : '<button type="button" class="btn sec" data-a="stop">Beenden</button>') : ''}
  ${e && canBack(e) && backSum(S, e.id) < -e.amount ? `<button type="button" class="btn sec" data-a="back-new" data-v="${e.id}">Geld zurückbekommen</button>` : ''}
  ${e ? '<button type="button" class="btn del" data-a="del">Löschen</button>' : ''}</form>`, extra || F.goal ? '' : `<div class="seg${fresh ? ' tri' : ''}"><button type="button" data-a="inc" data-v="" aria-pressed="${!F.inc}">Ausgabe</button><button type="button" data-a="inc" data-v="1" aria-pressed="${F.inc}">Einnahme</button>${fresh ? '<button type="button" data-a="move-new" aria-pressed="false">Umbuchung</button>' : ''}</div>`);
  drawCats(); extToggle(); taxSync(); drawDocs(); effect();
}
/* ---- Neue Buchung: eine Zeile mehr in der Rechnung ---- */
/* Fühlbarer Tipp auf dem iPhone: Safari vibriert nur, wenn ein echter Finger einen Schalter bewegt. Deshalb liegt über dem Knopf ein unsichtbares Etikett, das den Schalter #tap umlegt. */
const hx = () => isIOS ? '<label for="tap" class="hx" aria-hidden="true"></label>' : '';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'weg'];
const padHtml = () => `<div class="pad" role="group" aria-label="Zahlenfeld">${KEYS.map(k => `<button type="button" data-p="${k}" ${k === 'weg' ? 'class="weg" aria-label="Löschen"' : k === ',' ? 'aria-label="Komma"' : ''}>${k === 'weg' ? ic('weg') : k}${hx()}</button>`).join('')}</div>`;
/* Alle Felder, die submitEntry liest, stehen immer im Formular. Was selten gebraucht wird, liegt hinter „Mehr“. */
function newForm() {
  const s = summary(S, cur(), today()), has = S.tx.length || S.rec.length, acc = accountsOf(S).length;
  const row = (k, z, t, v) => `<li data-k="${k}"><i>${z}</i><span>${t}</span><b>${zahl(v)}</b></li>`;
  return `<form id="entry" class="neu tippt" novalidate>
  <div class="seg tri"><button type="button" data-a="inc" data-v="" aria-pressed="${!F.inc}">Ausgabe</button><button type="button" data-a="inc" data-v="1" aria-pressed="${F.inc}">Einnahme</button><button type="button" data-a="move-new" aria-pressed="false">Umbuchung</button></div>
  ${has ? `<ul class="rech">${row('in', '', 'Eingenommen', s.income + s.incomeOpen)}${row('fix', '−', 'Fixkosten', s.fix + s.fixOpen)}${row('spent', '−', 'Ausgegeben', s.spent)}${s.saved + s.savedOpen ? row('saved', '−', 'Gespart', s.saved + s.savedOpen) : ''}</ul>` : ''}
  <div class="zeile"><div class="z1"><i class="vz"></i><input class="wo" name="note" aria-label="Wofür" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" maxlength="80" value="${esc(F.note)}" placeholder="Wofür?"><label class="be"><span aria-hidden="true"></span><input class="amt" name="amount" inputmode="${TOUCH ? 'none' : 'decimal'}" autocomplete="off" aria-label="Betrag in Euro" value="${F.amount ? plain(F.amount) : ''}"></label></div>
  <div class="z2"><button type="button" data-a="dock" data-v="cat" aria-expanded="false"><span id="catT"></span>${ic('dn')}</button><label><span id="dateT"></span><input name="date" type="date" value="${F.date}" aria-label="Datum"></label>${acc ? `<label><span id="accT"></span><select name="acc" aria-label="Konto">${accOpts(F.acc)}</select></label>` : ''}<button type="button" data-a="dock" data-v="mehr" aria-expanded="false"><span id="moreSum">Mehr</span></button></div></div>
  <p class="sub" id="qHint" hidden></p><div id="multiL"></div>
  <div class="hero" id="danach" ${has ? '' : 'hidden'}><div><p class="lab"></p><p class="sub"></p></div><div class="w"><p class="big" aria-live="polite"></p><span class="dl" aria-hidden="true"><i></i><i></i></span></div></div><p class="hint2" id="eff"></p><p class="hint2 tipp">Auch mehrere auf einmal: „12 Rewe und 4 Bäcker“</p>
  <div class="chips" id="sug" hidden></div>${payScan()}${bonusFields()}
  <div id="mehr" class="mehr" hidden><label><span>Wie oft</span><select name="freq"><option value="">einmal</option>${Object.entries(FREQ).map(([k, t]) => `<option value="${k}" ${k === F.freq ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${moreFields()}</div>
  ${ERR}<div class="dock"><input type="hidden" name="cat" value="${F.cat || (F.inc ? 'gehalt' : 'sonst')}">${isIOS ? `<button type="button" class="btn sichern" data-a="go"><span>Speichern</span>${hx()}</button>` : '<button class="btn sichern"><span>Speichern</span></button>'}
  <div id="catBox" hidden><div class="cats" id="cats" role="group" aria-label="Kategorie"></div><div id="catNew"></div></div>${padHtml()}</div></form>`;
}
/* Mit dem Finger gibt es das eigene Zahlenfeld, mit Maus und Tastatur nicht. */
const TOUCH = matchMedia('(hover: none), (pointer: coarse)').matches;
/* Was unter der Zeile steht: Zahlenfeld, Kategorien oder die selteneren Angaben. */
function dock(v) {
  const f = $('#entry'), box = { pad: $('.pad', f), cat: $('#catBox'), mehr: $('#mehr') }; if (!box.cat || !box.pad) return; if (F.dock === v) v = 'pad'; if (v === 'pad' && !TOUCH) v = 'cat'; const was = F.dock; F.dock = v; f.classList.toggle('tippt', v === 'pad');
  for (const k in box) box[k].hidden = k !== v; $$('.z2 [data-a=dock]', f).forEach(b => b.setAttribute('aria-expanded', b.dataset.v === v));
  if (was === v) return; if (v === 'cat') $$('.cats button', box.cat).forEach((e, i) => MO.run(e, [{ opacity: 0, transform: 'translateY(14px) scale(.94)' }, { opacity: 1, transform: 'none' }], 380, { delay: 16 * i, easing: MO.spring })); else MO.run(box[v], [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], 320, { easing: MO.soft });
  if (v === 'mehr') box.mehr.scrollIntoView({ block: 'nearest', behavior: MO.on() ? 'smooth' : 'auto' });
}
/* Eine Taste des Zahlenfelds. Danach läuft alles so, als wäre im Feld getippt worden. */
function press(k) {
  const f = $('#entry'); if (!f?.classList.contains('neu')) return; let v = F.multi || F.q ? '' : f.amount.value.replace(/\./g, '').replace(/^(\d+),00$/, (m, a) => F.fresh ? a : m);
  if (F.fresh && k !== 'weg') v = ''; F.fresh = 0;
  if (k === 'leer') v = ''; else if (k === 'weg') v = v.slice(0, -1); else if (k === ',') v = v.includes(',') ? v : `${v || '0'},`; else { const [a, b] = v.split(','); if (b !== undefined ? b.length >= 2 : a.length >= 7) return void shake(); v = v === '0' ? k : v + k; }
  if (F.multi || F.q) { F.multi = F.q = null; drawMulti(); } f.amount.value = v; f.amount.dispatchEvent(new Event('input', { bubbles: true }));
}
const shake = () => MO.run($('.zeile .be'), [0, -5, 4, -3, 1, 0].map(x => ({ transform: `translateX(${x}px)` })), 260, { easing: 'linear' });
let WEGT = 0, PADT = -1e9;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('.pad [data-p]'); if (!b) return; PADT = performance.now(); b.classList.add('an'); press(b.dataset.p);
  if (b.dataset.p === 'weg') WEGT = setTimeout(() => press('leer'), 480);
}, { passive: true });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { clearTimeout(WEGT); $$('.pad .an').forEach(b => setTimeout(() => b.classList.remove('an'), 40)); }, { passive: true });
/* Sprachausgabe und Tastatur lösen nur einen Klick aus, keinen Fingerdruck. */
document.addEventListener('click', e => { const b = e.target.closest?.('.pad [data-p]'); if (b && performance.now() - PADT > 900) press(b.dataset.p); });
document.addEventListener('keydown', e => {
  const f = D().open && $('#entry.neu'); if (!f || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target;
  if (t === f.note && e.key === 'Enter') { e.preventDefault(); if (parseAmount(f.amount.value)) return f.requestSubmit(); t.blur(); if (!TOUCH) f.amount.focus(); return; }
  if (t.closest('input,select,textarea,button')) return; const k = /^\d$/.test(e.key) ? e.key : ',.'.includes(e.key) ? ',' : e.key === 'Backspace' ? 'weg' : ''; if (k) { e.preventDefault(); press(k); } else if (e.key === 'Enter') f.requestSubmit();
});
/* Der getippte Betrag, mit Tausenderpunkt. Jede neue Ziffer springt kurz auf. */
function showAmount(f) {
  const box = $('.be>span', f), [a, b] = f.amount.value.replace(/\.(?=\d{3})/g, '').replace('.', ',').split(','), t = a.replace(/\D/g, '').replace(/\B(?=(\d{3})+$)/g, '.') + (b === undefined ? '' : ',' + b), old = box.old || ''; if (old === t) return; box.old = t;
  box.innerHTML = [...t].map(c => `<i>${esc(c)}</i>`).join(''); if (t.length > old.length && t.length - old.length < 3) MO.run(box.lastChild, [{ transform: 'translateY(.34em) scale(.5)', opacity: .2 }, { transform: 'none', opacity: 1 }], 340, { easing: MO.spring });
  $('.zeile', f).style.setProperty('--n', Math.max(4, t.length));
}
/* Rechnet bei jeder Ziffer mit: Was ist danach noch frei? */
function drawNew(f) {
  const T = today(), s = summary(S, cur(), T), d = f.date.value, a = parseAmount(f.amount.value) || 0, cat = f.cat.value, back = !F.inc && f.ref?.checked, freq = f.freq.value, now = x => s.current && x >= s.from && x <= s.to;
  showAmount(f); $('.vz', f).textContent = F.inc || back ? '+' : '−'; $('#dateT').textContent = d === T ? 'Heute' : d === addDays(T, -1) ? 'Gestern' : validIso(d) ? dShort(d) : 'Datum'; $('#catT').textContent = F.touched.cat || !['sonst', 'einnahme'].includes(cat) ? CATS[cat] : 'Kategorie'; if ($('#accT')) $('#accT').textContent = accName(f.acc.value);
  const post = F.inc ? 'in' : cat === 'sparen' ? 'saved' : 'spent'; f.classList.toggle('ein', F.inc); $$('.rech li', f).forEach(l => l.classList.toggle('jetzt', l.dataset.k === post));
  const diff = F.multi ? sumBy(F.multi.filter(x => now(x.date)), x => x.amount) : now(d) && !freq ? F.inc || back ? a : -a : 0, left = s.free + diff, box = $('#danach'), big = $('.big', box), per = left > 0 && s.daysLeft > 1 ? Math.floor(left / s.daysLeft / 100) * 100 : 0, t = zahl(left), old = box.old;
  $('.lab', box).textContent = left < 0 ? diff ? 'Danach fehlen' : 'Zu viel verplant' : diff ? 'Danach frei' : 'Noch frei';
  $('.sub', box).textContent = freq && a ? 'Läuft danach von selbst weiter.' : a && !F.multi && !now(d) && validIso(d) ? `Zählt zum ${monthOf(periodOf(d, startOf(S)))}.` : left < 0 ? bis(s.to) : per ? `${eur0(per)} am Tag ${bis(s.to)}` : bis(s.to);
  if (old !== t) { box.old = t; big.textContent = t; big.style.setProperty('--n', t.length); big.classList.toggle('neg', left < 0); if (old) { roll(big, old, 0, 380); if (left < 0 && numOf(old) >= 0) MO.run($('.w', box), [0, -6, 5, -3, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), 340, { easing: 'linear', delay: 120 }); } }
  const b = !F.multi && diff < 0 && budgetsOf(S, cur(), T).find(b => b.c === cat), bl = b && b.left - a, e = $('#eff');
  let h = b ? bl < 0 ? `<span class="neg">Budget ${esc(CATS[b.c])}: ${eur0(-bl)} drüber.</span>` : `Budget ${esc(CATS[b.c])}: ${eur0(bl)} übrig.` : ''; if (diff < 0 && !F.multi && a >= 2000 && (left < 0 || a > s.free * .2)) h += ' <button type="button" class="link" data-a="buy">Kauf durchrechnen</button>'; if (e.old !== h) { e.innerHTML = h; e.old = h; }
}
/* Gehalt muss niemand abtippen: Bei Einnahmen steht der Scanner gleich unter dem Betrag, auch bei einem Gehalt, das noch keine Abrechnung hat. */
const payScan = () => F.quick || (F.mode === 'tx' && F.obj.cat === 'gehalt' && !F.obj.slip && !F.obj.bonus) ? `<button type="button" class="act ruhig" id="payScan" data-a="scan" data-v="lohn" ${F.inc ? '' : 'hidden'}>${ic('up')}<span><b>Gehaltsabrechnung einlesen</b><small>PDF oder Foto, bleibt auf diesem Gerät</small></span></button>` : '';
/* Selteneres, eingeklappt. Der Titel sagt, was darin schon eingetragen ist. */
function moreFields() {
  const e = F.obj, tx = ['new', 'tx'].includes(F.mode), open = F.tax || (F.mode === 'tx' && (e.lent || e.sp || F.ref)), l = e?.lent, part = e?.sp ? S.tx.filter(t => t.sp === e.sp) : [];
  if (!tx) return taxFields();
  return `${F.quick ? '<div id="moreD">' : `<details id="moreD" ${open ? 'open' : ''}><summary><span>Mehr Angaben</span></summary>`}${setField()}
  <div id="moreOut">${part.length > 1 ? `<p class="calc">Teil einer Zahlung über <b>${eur(Math.abs(sumBy(part, t => t.amount)))}</b>: ${part.map(t => `${esc(CATS[t.cat])} ${eur(Math.abs(t.amount))}`).join(', ')}.</p>` : ''}<div id="splitBox"></div><button type="button" class="link" data-a="split">${ic('split')}<span>Auf mehrere Kategorien aufteilen</span></button>
  <details ${l ? 'open' : ''}><summary>Für andere ausgelegt</summary>${l?.got ? `<p class="sub">${eur(l.v)} von ${esc(l.who)} sind seit ${dShort(l.got)} zurück.</p>` : ''}<div class="two">${moneyIn('lentV', 'Bekomme ich zurück in €', l?.v, 'nichts')}<label><span>Von wem</span><input name="lentW" maxlength="40" autocomplete="off" value="${esc(l?.who)}" placeholder="z. B. Lea" list="lentL"></label></div><datalist id="lentL">${[...new Set(S.tx.filter(t => t.lent).map(t => t.lent.who))].slice(-8).map(n => `<option value="${esc(n)}">`).join('')}</datalist><p class="sub gap">Der Betrag steht beim Monat, bis er zurück ist. Erst dann zählt er wieder als frei.</p></details>
  <label class="chk"><input type="checkbox" name="ref" ${F.ref ? 'checked' : ''}><span class="t">Das ist eine Rückzahlung, zum Beispiel für eine Retoure</span></label><div id="ofBox"></div></div>${taxFields()}${F.quick ? '</div>' : '</details>'}`;
}
/* ---- Geld zurück ---- */
/* Der Kauf, zu dem die Rückzahlung gehört. Passt genau ein Laden, wählt die App ihn vor. */
function ofDraw() {
  const box = $('#ofBox'), f = $('#entry'); if (!box) return; if (!f.ref.checked || F.inc) { box.innerHTML = box.old = ''; return; }
  const note = noteNow().trim(), a = parseAmount(f.amount.value) || 0, own = F.obj?.of, was = F.touched.of ? f.of?.value ?? '' : null, l = buysFor(S, { note, amount: a, date: f.date.value || today(), self: F.obj?.id }, sameShop);
  const id = was ?? (F.obj ? own || '' : note && l[0] && l[0].open >= a ? l[0].t.id : ''), keep = id && !l.some(x => x.t.id === id) && S.tx.find(t => t.id === id); if (keep) l.unshift({ t: keep });
  const html = l.length ? `<label><span>Zu welchem Kauf?</span><select name="of"><option value="">keinem bestimmten</option>${l.map(({ t }) => `<option value="${t.id}" ${t.id === id ? 'selected' : ''}>${dShort(t.date)}, ${esc(t.note || CATS[t.cat])}, ${eur(-t.amount)}</option>`).join('')}</select></label>` : '<p class="sub gap">Dazu gibt es keinen passenden Kauf. Die Rückzahlung senkt trotzdem deine Ausgaben.</p>';
  if (box.old !== html) { box.innerHTML = html; box.old = html; } ofPick(id);
}
/* Die Rückzahlung zählt in derselben Kategorie wie der Kauf. */
function ofPick(id) { const t = id && S.tx.find(t => t.id === id), f = $('#entry'); if (!t) return; if (!F.touched.cat && f.cat.value !== t.cat) setCat(t.cat); if (F.touched.of && !f.note.value.trim()) { f.note.value = t.note; if (F.quick) suggest(t.note); } }
/* Bei einem Kauf: was schon zurückkam, und der Weg, mehr einzutragen. */
const gotBack = e => { const l = S.tx.filter(t => t.of === e.id && t.amount > 0), s = sumBy(l, t => t.amount); return l.length ? `<div class="calc">Zurück: ${l.map(t => `<button type="button" class="link" data-a="edit-tx" data-v="${t.id}">${eur(t.amount)} am ${dShort(t.date)}</button>`).join(', ')}<br>${s >= -e.amount ? 'Der Kauf hat dich am Ende nichts gekostet.' : `Gekostet hat dich der Kauf <b>${eur(-e.amount - s)}</b>.`}</div>` : ''; };
const canBack = e => F.mode === 'tx' && e.amount < 0 && !e.goal && e.cat !== 'sparen';
function backSheet(id) {
  const t = S.tx.find(t => t.id === id), open = -t.amount - backSum(S, id); F = { buy: id };
  sheet('Geld zurück', `<form id="backF" class="f"><p class="sub">${esc(t.note || CATS[t.cat])}, ${eur(-t.amount)} am ${dLong(t.date)}${open < -t.amount ? `. Davon sind noch ${eur(Math.max(0, open))} offen` : ''}.</p>${moneyIn('sum', 'Zurückbekommen in €', Math.max(0, open))}<label><span>Datum</span><input name="date" type="date" value="${today()}"></label><p class="sub gap">Zählt nicht als Einnahme, sondern senkt deine Ausgaben bei ${esc(CATS[t.cat])}.</p>${ERR}<button class="btn">Speichern</button></form>`);
}
const extToggle = () => { const x = $('#ext'); if (x) { x.hidden = F.inc; $('#extInc').hidden = !F.inc; } if ($('#moreOut')) $('#moreOut').hidden = F.inc; if ($('#payScan')) $('#payScan').hidden = !F.inc; ofDraw(); if (F.quick) $('#entry').note.placeholder = F.inc ? 'Woher?' : 'Wofür?'; };

/* ---- Kategorien als Kacheln ---- */
/* Die acht, die du am häufigsten benutzt. Die Reihenfolge bleibt fest, solange das Blatt offen ist. */
function topCats() {
  const n = {}, from = addDays(today(), -120); for (const t of S.tx) if (!t.rid && t.date >= from) n[t.cat] = (n[t.cat] || 0) + 1;
  return EXPENSE.filter(c => c !== 'sparen').sort((a, b) => (n[b] || 0) - (n[a] || 0) || EXPENSE.indexOf(a) - EXPENSE.indexOf(b)).slice(0, 7);
}
function drawCats() {
  const box = $('#cats'); if (!box) return; const v = $('#entry').cat.value; let l = F.inc ? INCOME : F.allcats ? EXPENSE : F.tops;
  if (!l.includes(v) && CATS[v]) l = [...l.slice(0, 6), v];
  /* Nur neu zeichnen, wenn sich etwas ändert. Sonst geht ein Tipp verloren, der gerade das Textfeld verlässt. */
  const html = l.map(c => `<button type="button" data-a="ecat" data-v="${c}" aria-pressed="${c === v}">${ic(c)}<span>${esc(CATS[c])}</span></button>`).join('') + (F.inc || F.allcats ? `<button type="button" class="more" data-a="ecat-new">${ic('plus')}<span>Eigene</span></button>` : `<button type="button" class="more" data-a="ecat-all">${ic('sonst')}<span>Alle</span></button>`); if (box.old !== html) { box.innerHTML = html; box.old = html; }
}
const setCat = k => { const f = $('#entry'); if (f?.cat) { f.cat.value = k; drawCats(); } };
const setCatLab = t => { const l = $('#catLab'); if (l) l.textContent = t; };
/* Wer die Kategorie einer Buchung ändert, meint oft alle gleichen. */
function sameAsk() {
  const v = $('#entry').cat.value; setCatLab('Kategorie'); if (F.mode !== 'tx' || !F.obj.note) return;
  const n = S.tx.filter(x => x.id !== F.obj.id && norm(x.note) === norm(F.obj.note) && x.cat !== v).length; $('#same').innerHTML = n ? `<label class="chk gap"><input type="checkbox" name="all" checked><span class="t">Auch ${n === 1 ? 'die andere Buchung' : `die ${n} anderen Buchungen`} „${esc(F.obj.note)}“ ändern</span></label>` : '';
}
const CATICONS = ['wohnen', 'lebensmittel', 'essen', 'mobil', 'shopping', 'freizeit', 'gesund', 'abos', 'vers', 'netz', 'bildung', 'reisen', 'gift', 'paw', 'sport', 'music', 'people', 'work', 'cam', 'home', 'gehalt', 'einnahme', 'cube', 'sonst'];
const iconPick = v => `<div class="chips wrap icons" role="radiogroup" aria-label="Symbol">${CATICONS.map(k => `<button type="button" data-a="cicon" data-v="${k}" aria-pressed="${k === v}" aria-label="Symbol ${k}">${ic(k)}</button>`).join('')}</div>`;
function setInc(v, cat) {
  if (F.inc === v && !cat) return;
  F.inc = v; $$('.seg [data-a=inc]', D()).forEach(b => b.setAttribute('aria-pressed', String(!!b.dataset.v === v)));
  $('#catNew').innerHTML = ''; setCat(cat || (v ? 'einnahme' : 'sonst')); extToggle(); taxSync(); effect();
}

/* ---- Vorschläge und Kurzschrift ---- */
/* „12,50 Rewe gestern“ im Textfeld: Betrag, Datum und Rhythmus wandern in ihre Felder. Nur solange kein Betrag eingetippt ist. */
function quickSync(done) {
  const f = $('#entry'), h = $('#qHint'); if (!F?.quick || F.touched.amount) return;
  /* Zwei Beträge in einem Satz sind zwei Buchungen. */
  const l = parseSaid(f.note.value, today()); for (const x of l) if (x.note) x.note = spell(S, x.note); if (l.length > 1) { F.q = null; h.hidden = true; F.multi = saidList(l); f.amount.value = plain(sumBy(F.multi, x => Math.abs(x.amount))); drawMulti(); return effect(); }
  if (F.multi) { F.multi = null; f.amount.value = ''; drawMulti(); }
  const p = l[0] || parseQuick(f.note.value, today()), w = payWith(S, p.note);
  if (!p.amount) { if (F.q) { f.amount.value = ''; F.q = null; } h.hidden = true; return; }
  F.q = { ...p, note: f.acc ? w.note : p.note }; f.amount.value = plain(p.amount); if (!F.touched.date) f.date.value = p.date || today(); if (!F.touched.freq) f.freq.value = p.freq || '';
  h.hidden = false; h.textContent = `Verstanden: ${F.q.note || 'ohne Text'}, ${eur(p.amount)}, ${p.date && p.date !== today() ? dDay(p.date) : 'heute'}`; autoCat(p.plus); accSync(f, w); setSync(f);
  if (done) { f.note.value = F.q.note; F.q = null; F.touched.amount = 1; h.hidden = true; taxSync(); }
}
const noteNow = () => F.q ? F.q.note : $('#entry').note.value;
function autoCat(plus) {
  const f = $('#entry'); if (!f?.cat || F.touched.cat) return;
  /* „Erstattung Deutschlandticket“ ist Geld vom Arbeitgeber, „Deutschlandticket“ die Ausgabe. */
  const note = noteNow(), own = Object.hasOwn(S.rules, norm(note)), b = own ? null : plus || (F.touched.inc && F.inc) ? guessBonus(note) : bonusIncome(note), g = b ? bonusCat(b) : guessCat(note, S.rules), inc = g ? INCOME.includes(g) : plus || (F.touched.inc && F.inc);
  if (F.touched.inc && g && inc !== F.inc) return;
  setInc(!!inc, g && CATS[g] ? g : (inc ? 'einnahme' : 'sonst')); setCatLab(g ? 'Kategorie, automatisch erkannt' : 'Kategorie');
}

/* ---- Aufteilen ---- */
const splitRead = () => $$('#splitBox [data-i]').map(r => ({ v: $('input', r).value, cat: $('select', r).value }));
function splitDraw(l) {
  $('#splitBox').innerHTML = l.map((p, i) => `<div class="two" data-i="${i}">${moneyIn('sp' + i, i ? 'Noch ein Teil in €' : 'Davon in €', null)}<label><span>für</span><select name="sc${i}">${catOpts(false, p.cat)}</select></label></div>`).join('') + (l.length ? '<p class="sub gap" id="splitSay"></p>' : ''); l.forEach((p, i) => { $('#entry')['sp' + i].value = p.v; }); splitSync();
}
function splitSync() { const e = $('#splitSay'), f = $('#entry'); if (!e) return; const a = parseAmount(f.amount.value) || 0, s = sumBy(splitRead(), p => parseAmount(p.v) || 0); e.textContent = !a ? 'Trag oben den ganzen Betrag ein.' : s >= a ? 'Die Teile sind zusammen so groß wie der ganze Betrag.' : `${eur(a - s)} bleiben bei ${CATS[f.cat.value]}.`; }

/* ---- Speichern ---- */
/* Nennt gleich, was jetzt noch frei ist. Das ist die Zahl, wegen der man einträgt. */
function savedText(date, cat) { const s = summary(S, cur(), today()); return s.current && date >= s.from && date <= s.to && cat !== 'sparen' && s.free > 0 ? `Gespeichert, noch ${eur0(s.free)} frei` : 'Gespeichert'; }
/* Was beim Schließen schon getippt war. Nur für neue Buchungen. */
function draftOf() {
  const f = $('#entry'); if (!F?.quick || !f) return null; if (F.multi) return { note: f.note.value, raw: 1 };
  const a = parseAmount(f.amount.value); return a ? { amount: a, note: noteNow(), cat: f.cat.value, date: f.date.value, inc: F.inc, touched: { ...F.touched, amount: 1, cat: 1 } } : null;
}
function submitEntry(f) {
  quickSync(true); if (F.multi) { const l = F.multi, back0 = UI.ck; change(`${l.length} Buchungen gespeichert`, () => putTx(l)); MO.aim = 'x'; close(); haken(); return backToCheck(back0); }
  const a = parseAmount(f.amount.value), date = f.date.value, note = f.note.value.trim(), e = F.obj, mode = F.mode, goal = F.goal, out = $('#moreOut') && !$('#moreOut').hidden, parts = out ? splitRead().filter(p => p.v.trim()).map(p => ({ v: parseAmount(p.v), cat: p.cat })) : [], used = sumBy(parts, p => p.v || 0), lv = out ? readAmt(f.lentV.value) : null, who = out ? f.lentW.value.trim() : '', once = f.once ? readAmt(f.once.value) : null;
  const err = !a ? 'Gib einen Betrag ein, zum Beispiel 12,50.' : !validIso(date) ? 'Wähle ein Datum.' : date < '2000-01-01' ? 'Das Datum liegt zu weit zurück.' : mode === 'rec' && !note ? 'Gib den Fixkosten einen Namen.' : parts.some(p => !p.v) ? 'Prüfe die Beträge beim Aufteilen.' : used >= a && parts.length ? 'Die Teile müssen zusammen kleiner sein als der ganze Betrag.' : Number.isNaN(lv) || lv > a - used ? 'Prüfe den Betrag, den du zurückbekommst.' : lv && !who ? 'Trag ein, von wem du das Geld zurückbekommst.' : Number.isNaN(once) ? 'Prüfe den einmaligen Betrag.' : '';
  if (err) { if ($('#moreD') && (parts.length || lv)) $('#moreD').open = true; if (F.quick) { if (!a) shake(); else if ((parts.length || lv) && F.dock !== 'mehr') dock('mehr'); } return showErr(f, err); }
  const tx = goal ? { tax: null } : readTax(f), files = F.docs?.length ? [...F.docs] : null; if (tx.err) return showErr(f, tx.err);
  const bo = goal ? null : readBonus(f, a); if (bo?.err) return showErr(f, bo.err);
  const extra = { ...(tx.tax ? { tax: tx.tax } : {}), ...(files ? { docs: files } : {}), ...(bo ? { bonus: bo.bonus } : {}), ...(f.set?.value ? { set: f.set.value } : {}), ...(f.acc?.value ? { acc: f.acc.value } : {}) }, back0 = UI.ck;
  if (mode === 'extra') {
    const o = { id: e?.id || uid(), date, amount: TAX[tx.tax.k].inc ? a : -a, note: note || TAX[tx.tax.k].name, ...extra };
    close(); UI.ty = Math.max(firstTaxYear, Math.min(+today().slice(0, 4), +date.slice(0, 4)));
    return change('Gespeichert', () => { S.tax.extra = [...S.tax.extra.filter(t => t.id !== o.id), o]; });
  }
  const cat = goal ? 'sparen' : f.cat.value, isInc = INCOME.includes(cat), ref = out && f.ref.checked && !isInc, amount = isInc ? bo?.amount ?? a : ref ? a : -a, freq = f.freq?.value || '', back = !goal && amount < 0 && !!f.back?.checked, nk = norm(note), all = f.all?.checked, day = +date.slice(8);
  if (lv && !isInc && !ref && !freq) extra.lent = { v: lv, who, ...(e?.lent?.got ? { got: e.lent.got } : {}) };
  if (ref && !freq && !parts.length && f.of?.value) extra.of = f.of.value;
  const n0 = S.tx.length, F0 = F, was = catsNow(S), cut = parts.length && !isInc && !freq, sg = ref ? 1 : -1, gid = e?.sp || uid();
  let made; change(() => bo?.cut ? `Gespeichert, ${eur(bo.cut)} normales Gehalt abgezogen` : savedText(date, cat), () => {
    if (note && mode !== 'rec' && !goal && !cut && !e?.sp) S.rules[norm(note)] = cat;
    /* Bei Fixkosten gilt die Steuerwahl für alle Zahlungen mit diesem Namen. */
    if ((mode === 'rec' || (mode === 'new' && freq)) && note) { if (tx.tax) S.tax.rules[norm(note)] = tx.tax.k; else if (e) delete S.tax.rules[norm(note)]; }
    /* Erstattung: bei Fixkosten für alle Zahlungen, bei einer Buchung nur für diese. */
    if ((mode === 'rec' || (mode === 'new' && freq)) && nk && (back || Object.hasOwn(S.backs, nk))) S.backs[nk] = back;
    if (!freq && amount < 0 && back !== (S.backs[nk] ?? false)) extra.back = back;
    learnBack(bo?.bonus);
    const split = (keep, c) => { for (const [i, p] of parts.entries()) S.tx.push({ id: uid(), date, amount: sg * p.v, note, cat: p.cat, c: c + i + 1, sp: gid, ...(keep.acc ? { acc: keep.acc } : {}), ...(keep.set ? { set: keep.set } : {}) }); return { amount: sg * (a - used), sp: gid }; };
    if (mode === 'rec') {
      const x = f.end.value && !F.inc ? { end: f.end.value, notice: +f.notice.value, renew: +f.renew.value } : { end: null, notice: 0, renew: 0 };
      const v = { name: note, amount, cat, freq, next: date, acc: extra.acc || null, wd: F0.inc && f.wd.value || null, ...x };
      if (e) { const r = S.rec.find(r => r.id === e.id); if (r.next !== date) r.day = day; Object.assign(r, v); if (once && once !== a) r.once = { d: date, a: amount < 0 ? -once : once }; else delete r.once; } else S.rec.push({ id: uid(), day, ...v });
    } else if (mode === 'tx') {
      const t = S.tx.find(t => t.id === e.id), r = t.rid && S.rec.find(r => r.id === t.rid);
      if (f.carry?.checked && r) r.amount = amount;
      if (all) S.tx.forEach(x => { if (norm(x.note) === norm(e.note) && INCOME.includes(x.cat) === isInc) x.cat = cat; });
      for (const k of ['tax', 'docs', 'bonus', 'back', 'lent', ...(f.ref ? ['of'] : []), ...(f.set ? ['set'] : []), ...(f.acc ? ['acc'] : [])]) delete t[k]; Object.assign(t, { amount, date, note, cat }, extra); if (cut) Object.assign(t, split(extra, t.c));
      if (freq) { const id = uid(); t.rid = id; S.rec.push({ id, name: note || CATS[cat], amount, cat, freq, day, next: advance(date, freq, day), acc: extra.acc || null }); }
    } else if (freq) S.rec.push({ id: uid(), name: note || CATS[cat], amount, cat, freq, day, next: date, acc: extra.acc || null });
    else { const c = Date.now(); S.tx.push({ id: made = uid(), date, amount, note, cat, c, ...(goal ? { goal } : {}), ...extra, ...(cut ? split(extra, c) : {}) }); }
    alignBacks(S, was);
  });
  const auto = S.tx.length - n0;
  if (freq && mode !== 'tx') toast(auto > 1 ? `Gespeichert und ${auto} vergangene Zahlungen eingetragen` : 'Gespeichert, läuft ab jetzt automatisch', true);
  if (made) { MO.aim = MO.goal = made; sayFrom($('.be>span', f) || f.amount, amount); } close(); if (F0.quick) haken(); if (F0.scan && SC) return scanNext(); backToCheck(back0);
}

/* ---- Geld, das andere dir schulden ---- */
function lentSheet(key) {
  const o = lentOpen(S).find(o => o.key === key); if (!o) return close(); F = { lent: key };
  sheet(`Von ${esc(o.who)}`, `<p class="big">${eur(o.sum)}</p><p class="sub">Bekommst du noch zurück. In „Noch frei“ zählt es erst, wenn es da ist.</p><button class="btn" data-a="lent-got">Alles ist zurück</button>
  <section><h3>Ausgelegt</h3><ul class="list">${o.items.map(t => `<li class="pair"><button class="row" data-a="edit-tx" data-v="${t.id}"><span class="m"><b>${esc(t.note || CATS[t.cat])}</b><small>${dShort(t.date)}, insgesamt ${eur(-t.amount)}</small></span><span class="a">${eur(t.lent.v)}</span></button><button class="link" data-a="lent-got" data-v="${t.id}" aria-label="${esc(t.note)} ist zurück">Ist zurück</button></li>`).join('')}</ul></section>`);
}

/* ---- Eigene Kategorien verwalten ---- */
const catSettings = () => `<p class="sub">Sie stehen beim Eintragen neben den festen Kategorien und lassen sich auch für Budgets nutzen.</p>${S.cats.length ? `<ul class="list">${S.cats.map(c => `<li><button class="row" data-a="cat-edit" data-v="${c.id}">${tile(c.id)}<span class="m"><b>${esc(c.name)}</b><small>${c.inc ? 'Einnahme' : 'Ausgabe'}</small></span>${ic('r')}</button></li>`).join('')}</ul>` : ''}<button class="btn sec" data-a="cat-edit">Kategorie anlegen</button>`;
function ownCatSheet(id) {
  const c = S.cats.find(c => c.id === id); F = { own: id, icon: c?.icon || 'sonst', inc: !!c?.inc };
  sheet(c ? 'Kategorie ändern' : 'Neue Kategorie', `<form id="ownF" class="f">${c ? '' : '<div class="seg"><button type="button" data-a="own-inc" data-v="" aria-pressed="true">Ausgabe</button><button type="button" data-a="own-inc" data-v="1" aria-pressed="false">Einnahme</button></div>'}<label><span>Name</span><input name="what" maxlength="40" autocomplete="off" value="${esc(c?.name)}" placeholder="z. B. Haustier"></label><label>Symbol</label>${iconPick(F.icon)}${ERR}<button class="btn">Speichern</button>${c ? '<button type="button" class="btn del" data-a="cat-del">Löschen, Buchungen kommen zu Sonstiges</button>' : ''}</form>`);
}
function addCat(name, icon, inc) { const id = 'x' + uid(); S.cats.push({ id, name, icon, ...(inc ? { inc: true } : {}) }); useCats(S.cats); return id; }

const A_EINTRAG = {
  add: () => entry({}), dock: v => dock(v), go: () => $('#entry').requestSubmit(),
  inc: v => { F.touched.inc = 1; setInc(!!v); },
  ecat: v => { F.touched.cat = 1; setCat(v); sameAsk(); splitSync(); taxSync(); effect(); if (F.quick) dock('pad'); }, 'ecat-all': () => { F.allcats = 1; drawCats(); },
  'ecat-new': () => { F.icon = 'sonst'; $('#catNew').innerHTML = `<div class="calc"><label style="margin-top:0"><span>Neue Kategorie</span><input name="catName" maxlength="40" autocomplete="off" placeholder="z. B. Haustier"></label>${iconPick('sonst')}<button type="button" class="btn sec" data-a="ecat-add">Anlegen</button></div>`; $('#entry').catName.focus(); },
  'ecat-add': () => { const f = $('#entry'), n = f.catName.value.trim(), inc = F.inc, ico = F.icon; if (!n) return f.catName.focus(); let id; change('Kategorie angelegt', () => { id = addCat(n, ico, inc); }); $('#catNew').innerHTML = ''; F.touched.cat = 1; F.allcats = 0; setCat(id); sameAsk(); effect(); if (F.quick) dock('pad'); },
  'back-new': backSheet,
  cicon: (v, b) => { F.icon = v; $$('[data-a=cicon]', D()).forEach(x => x.setAttribute('aria-pressed', x === b)); },
  /* Ein früherer Empfänger: Text und Kategorie, der Betrag bleibt deiner. */
  sug: v => { const t = S.tx.find(t => t.id === v), f = $('#entry'); f.note.value = t.note; F.q = null; $('#qHint').hidden = true; F.touched.cat = 1; setInc(INCOME.includes(t.cat), t.cat); setCatLab('Kategorie'); accSync(f); taxSync(); suggest(t.note); effect(); if (!f.amount.value && !TOUCH) f.amount.focus(); },
  split: () => { const l = splitRead(), used = new Set(l.map(p => p.cat)); splitDraw([...l, { v: '', cat: ['shopping', 'gesund', 'freizeit', 'sonst'].find(c => !used.has(c) && c !== $('#entry').cat.value) || 'sonst' }]); $$('#splitBox input').at(-1).focus(); },
  lent: lentSheet,
  'lent-got': v => { const key = F.lent, l = lentOpen(S).find(o => o.key === key).items.filter(t => !v || t.id === v); close(); change('Das Geld ist zurück', () => { for (const [i, t] of l.entries()) { S.tx.push({ id: uid(), date: today(), amount: t.lent.v, note: `Zurück von ${t.lent.who}`, cat: t.cat, c: Date.now() + i, ...(t.acc ? { acc: t.acc } : {}) }); t.lent.got = today(); } }); if (v) lentSheet(key); },
  'cat-edit': v => ownCatSheet(v), 'own-inc': (v, b) => { F.inc = !!v; $$('#ownF .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  'cat-del': () => { const id = F.own, inc = F.inc; change('Kategorie gelöscht', () => { const to = inc ? 'einnahme' : 'sonst'; for (const l of [S.tx, S.rec]) for (const t of l) if (t.cat === id) t.cat = to; for (const k in S.rules) if (S.rules[k] === id) delete S.rules[k]; delete S.budgets[id]; for (const k in S.shift) delete S.shift[k][id]; S.cats = S.cats.filter(c => c.id !== id); useCats(S.cats); }); settingsSheet('cats'); }
};
const SUB_EINTRAG = {
  backF: f => {
    const buy = S.tx.find(t => t.id === F.buy), a = parseAmount(f.sum.value), date = f.date.value, back0 = UI.ck; if (!a) return showErr(f, 'Gib einen Betrag ein, zum Beispiel 12,50.'); if (!validIso(date) || date < buy.date) return showErr(f, 'Wähle ein Datum nach dem Kauf.');
    if (a > -buy.amount - backSum(S, buy.id)) return showErr(f, `Mehr als ${eur(-buy.amount - backSum(S, buy.id))} kann davon nicht zurückkommen.`);
    let id; change(() => savedText(date, buy.cat), () => { S.tx.push({ id: id = uid(), date, amount: a, note: buy.note, cat: buy.cat, c: Date.now(), of: buy.id, ...(buy.acc ? { acc: buy.acc } : {}) }); }); MO.aim = MO.goal = id; sayFrom(f.sum, a); close(); backToCheck(back0);
  },
  ownF: f => { const name = f.what.value.trim(), { own: id, icon, inc } = F; if (!name) return showErr(f, 'Gib der Kategorie einen Namen.'); if (Object.entries(CATS).some(([k, n]) => k !== id && norm(n) === norm(name))) return showErr(f, 'Diese Kategorie gibt es schon.'); change('Kategorie gespeichert', () => { const c = S.cats.find(c => c.id === id); if (c) { Object.assign(c, { name, icon }); useCats(S.cats); } else addCat(name, icon, inc); }); settingsSheet('cats'); }
};
function entryInput(t) {
  F.touched[t.name] = 1;
  if (t.name === 'amount') { if (!t.value) delete F.touched.amount; F.q = null; if ($('#qHint')) $('#qHint').hidden = true; if (F.multi) { F.multi = null; drawMulti(); } splitSync(); if (F.quick) suggest(t.form.note.value); }
  if (t.name === 'note' && !F.obj && F.mode !== 'extra') { quickSync(); if (!F.q) { autoCat(); accSync(t.form); } suggest(F.q || F.multi ? '\u0000' : t.value); }
  if (/^s[pc]\d/.test(t.name)) splitSync();
  if (t.name === 'date') setSync(t.form);
  if (t.name === 'of') ofPick(t.value); else if (['ref', 'note', 'amount', 'date'].includes(t.name)) ofDraw();
  taxSync(); effect();
}
