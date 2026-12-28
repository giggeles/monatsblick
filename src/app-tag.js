/* Oberfläche für jeden Tag: Schnell eintragen, Wirkung beim Tippen, Kauf durchrechnen, mehrere Zahlungen in einem Satz. Gerechnet wird in kauf.js. */
const monthTo = d => df({ day: 'numeric', month: 'long' })(d);

/* ---- Schnell eintragen ---- */
/* Mit Preis: Ein Tipp trägt ein. Ohne Preis schwankt der Betrag, dann fragt das Blatt danach. */
const habChip = (x, a = x.amount) => `<button type="button" data-a="hab" data-v="${esc(x.key)}">${esc(x.name)}${a ? `<small>${zahl(a)}</small>` : ''}${hx()}</button>`;
function quickRow(s) { const l = s.current ? habits(S, today()) : []; return l.length ? `<section class="quick"><p class="sub" id="quickL">Schnell eintragen</p><div class="chips" role="group" aria-labelledby="quickL">${l.map(x => habChip(x)).join('')}</div></section>` : ''; }
/* extra: das Projekt, in dessen Zeitraum der Tag fällt */
function putTx(l) { const c = Date.now(); l.forEach((x, i) => { const p = setFor(S, x.date); S.tx.push({ id: uid(), date: x.date, amount: x.amount, note: x.note, cat: x.cat, c: c + i, ...(x.acc ? { acc: x.acc } : {}), ...(p ? { set: p.id } : {}) }); }); return l.length === 1 ? S.tx.at(-1).id : ''; }
function putHabit(x, a) {
  const T = today(), f = D().open && $('#entry'), date = F?.touched?.date && validIso($('#entry').date.value) ? $('#entry').date.value : T, back0 = UI.ck; let id;
  change('Gespeichert', () => { id = putTx([{ date, amount: -a, note: x.name, cat: x.cat, acc: x.acc }]); }); MO.aim = MO.goal = id; sayFrom(f ? $('.be>span', f) || f.amount : MO.src, -a); close(); haken();
  toast(`${x.name}, ${eur(a)}${date === T ? '' : `, ${dShort(date)}`}`, true, `<button data-a="edit-tx" data-v="${id}">Ändern</button>`); backToCheck(back0);
}
function habit(key) {
  const f = D().open && $('#entry'), typed = f && !F.obj ? parseAmount(f.amount.value) : null, x = habits(S, today(), 99, typed || 1).find(x => x.key === key); if (!x) return;
  if (typed || x.amount) return putHabit(x, typed || x.amount);
  if (!f) entry({ note: x.name, cat: x.cat, touched: { cat: 1 } }); else { f.note.value = x.name; F.touched.cat = 1; setInc(false, x.cat); setCatLab('Kategorie'); accSync(f); taxSync(); suggest(x.name); effect(); }
  if (!TOUCH) $('#entry').amount.focus();
}
/* Vorschläge im Blatt: ohne Text deine Gewohnheiten, mit Text alles, was so anfängt. */
function suggest(q) {
  const box = $('#sug'), f = $('#entry'); if (!box) return; const n = norm(q), a = parseAmount(f.amount.value), T = today(), old = {};
  let l = habits(S, T, n ? 99 : 8, a);
  if (n) { l = l.filter(x => x.key.startsWith(n) && x.key !== n); for (const t of S.tx) if (isFree(t) && t.amount < 0 && t.note) { const k = norm(t.note); if (k.startsWith(n) && k !== n && !(old[k]?.date > t.date)) old[k] = t; } for (const x of l) delete old[x.key]; }
  const html = (F.inc ? [] : l.slice(0, 7)).map(x => habChip(x, a ? null : x.amount)).join('') + (n && !F.inc ? Object.values(old).slice(0, 7).map(t => `<button type="button" data-a="sug" data-v="${t.id}">${esc(t.note)}</button>`).join('') : '');
  if (box.old !== html) { box.innerHTML = html; box.old = html; box.hidden = !html; }
}

/* ---- Was der Betrag mit dem Monat macht, schon beim Tippen ---- */
function effect() {
  const box = $('#eff'); if (!box) return; const f = $('#entry'); if (F.quick) return drawNew(f); const T = today(), a = F.multi ? sumBy(F.multi, x => x.amount < 0 ? -x.amount : 0) : parseAmount(f.amount.value), d = f.date.value, s = summary(S, cur(), T), old = F.mode === 'tx' && F.obj.amount < 0 && F.obj.date >= s.from && F.obj.date <= s.to ? -F.obj.amount : 0;
  let h = ''; const on = a && !(old && a === old && f.cat.value === F.obj.cat && d === F.obj.date) && !F.inc && s.current && d >= s.from && d <= s.to && !f.freq?.value && !f.ref?.checked && f.cat?.value !== 'sparen';
  if (on) {
    const left = s.free + old - a, b = !F.multi && budgetsOf(S, cur(), T).find(b => b.c === f.cat.value), bl = b && b.left + (F.obj?.cat === b.c ? old : 0) - a;
    h = left < 0 ? `<span class="neg">Danach fehlen ${eur0(-left)} bis ${monthTo(s.to)}.</span>` : `Danach noch <b>${eur0(left)}</b> frei${s.daysLeft > 1 ? `, ab morgen ${eur0(perNext(left, s.daysLeft))} am Tag` : ''}.`;
    if (b) h += bl < 0 ? ` <span class="neg">Budget ${esc(CATS[b.c])} ${eur0(-bl)} drüber.</span>` : ` Budget ${esc(CATS[b.c])}: ${eur0(bl)} übrig.`;
    if (F.mode === 'new' && !F.multi && a >= 2000 && (left < 0 || a > (s.free + old) * .2)) h += ' <button type="button" class="link" data-a="buy">Kauf durchrechnen</button>';
  }
  if (box.old !== h) { box.innerHTML = h; box.old = h; }
}

/* ---- Kauf durchrechnen ---- */
function buySheet(a, note = '') {
  UI.ck = null; F = { buy: 1, months: 3, note, cat: '' };
  sheet('Kauf durchrechnen', `<form id="buyF" class="f" novalidate><label class="bigamt"><input class="amt" name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" aria-label="Preis in Euro" value="${a ? plain(a) : ''}"><span aria-hidden="true">€</span></label>
  <label><span>Was möchtest du kaufen?</span><input name="note" autocomplete="off" maxlength="60" enterkeyhint="done" value="${esc(note)}" placeholder="z. B. Kopfhörer"></label><div id="buyO"></div>${ERR}</form>`);
  buyDraw(); if (!a) $('#buyF').amount.focus();
}
function buyDraw() {
  const f = $('#buyF'), T = today(), a = parseAmount(f.amount.value), box = $('#buyO'); if (!a) { box.innerHTML = '<p class="sub gap">Trag den Preis ein. Dann siehst du, was er mit deinem Monat macht.</p>'; F.at = null; return; }
  const x = buyCheck(S, a, T), w = x.now, pot = Math.max(1, w.free + a), was = F.at ?? 100, now = Math.max(0, Math.min(100, w.free / pot * 100)), rate = buyRate(a, F.months), end = shiftMonth(T.slice(0, 7), F.months), less = Math.round(rate / 30);
  const row = (t, sub, v, cls = '') => `<li><div><span>${t}<small>${sub}</small></span><b class="${cls}">${v}</b></div></li>`;
  box.innerHTML = `<h2 class="${x.fit === 'nein' ? 'neg' : ''}">${{ ja: 'Passt in diesen Monat.', knapp: 'Geht, danach wird es knapp.', nein: 'Passt nicht in diesen Monat.' }[x.fit]}</h2>
  <div class="bar kauf"><i style="width:${now.toFixed(1)}%"></i></div>
  <ul class="sum">${row('Jetzt kaufen', w.free < 0 ? `bis ${monthTo(w.to)} zu wenig` : w.days > 1 ? `ab morgen ${eur0(w.per)} am Tag statt ${eur0(w.was)}, bis ${monthTo(w.to)}` : `bis ${monthTo(w.to)}`, w.free < 0 ? `${eur0(-w.free)} fehlen` : `${eur0(w.free)} frei`, w.free < 0 ? 'neg' : '')}
  ${w.low ? row('Dein Konto', `tiefster Stand der nächsten sechs Wochen, am ${dShort(w.low.date)}, ohne andere Einkäufe`, eur0(w.low.b), w.low.b < 0 ? 'neg' : '') : ''}
  ${x.next ? row(`Ab ${monthTo(x.next.from)} kaufen`, `${eur0(x.next.pot)} sind im ${monthOf(x.next.ym)} nach den Fixkosten frei`, x.next.free < 0 ? `${eur0(-x.next.free)} fehlen` : `${eur0(x.next.free)} frei`, x.next.free < 0 ? 'neg' : '') : ''}</ul>
  <section><h3>Oder ansparen</h3><div class="seg vier">${[2, 3, 6, 12].map(m => `<button type="button" data-a="buy-m" data-v="${m}" aria-pressed="${m === F.months}">${m} Monate</button>`).join('')}</div>
  <p class="gap"><b>${eur0(rate)}</b> im Monat, fertig im ${mName(end)}.</p><p class="sub">Dein Tagesbetrag sinkt um etwa ${eur(less)}.${x.rest !== null ? ` Zuletzt blieben im Schnitt ${x.rest < 0 ? 'keine Reserven' : eur0(x.rest)} im Monat übrig.` : ''}</p></section>
  <button type="button" class="btn" data-a="buy-goal">Als Sparziel anlegen</button><button type="button" class="btn sec" data-a="buy-now">Gekauft, jetzt eintragen</button>`;
  if (Math.abs(was - now) > .5) MO.run($('.kauf i', box), [{ width: `${was}%` }, { width: `${now}%` }], 420); F.at = now;
}

/* ---- Mehrere Zahlungen in einem Satz ---- */
function saidList(l) {
  return l.map(p => { const w = payWith(S, p.note), g = guessCat(w.note, S.rules), inc = p.plus || INCOME.includes(g); return { amount: inc ? p.amount : -p.amount, date: p.date || (F.touched.date && validIso($('#entry').date.value) ? $('#entry').date.value : today()), note: w.note.slice(0, 80), acc: w.acc || lastAcc(S, w.note), cat: inc ? INCOME.includes(g) ? g : 'einnahme' : g && !INCOME.includes(g) ? g : 'sonst' }; });
}
function drawMulti() {
  const f = $('#entry'), l = F.multi; f.classList.toggle('multi', !!l); $('#multiL').innerHTML = l ? `<ul class="list">${l.map(x => `<li><div class="row">${tile(x.cat)}<span class="m"><b>${esc(x.note || CATS[x.cat])}</b><small>${esc(CATS[x.cat])}, ${x.date === today() ? 'heute' : dShort(x.date)}</small></span>${signed(x.amount)}</div></li>`).join('')}</ul>` : '';
  $('.sichern span', f).textContent = l ? `${l.length} Buchungen speichern` : 'Speichern';
}

const A_TAG = {
  hab: habit,
  buy: () => { const f = D().open && $('#entry'); buySheet(f ? parseAmount(f.amount.value) : null, f ? noteNow() : ''); },
  'buy-m': v => { F.months = +v; F.note = $('#buyF').note.value; buyDraw(); },
  'buy-now': () => { const f = $('#buyF'), n = f.note.value.trim(); entry({ amount: parseAmount(f.amount.value), note: n, cat: guessCat(n, S.rules) || 'shopping', touched: { amount: 1, cat: 1 } }); },
  'buy-goal': () => {
    const f = $('#buyF'), a = parseAmount(f.amount.value), name = f.note.value.trim(), rate = buyRate(a, F.months), day = Math.min(28, payRec(S)?.day || 1);
    if (!name) { showErr(f, 'Gib dem Ziel einen Namen, zum Beispiel Kopfhörer.'); return f.note.focus(); }
    close(); change(`Sparziel ${name} angelegt`, () => { const id = uid(); S.goals.push({ id, name, target: a, start: 0 }); S.rec.push({ id: uid(), name, amount: -rate, cat: 'sparen', freq: 'm1', day, next: nextDay(day), goal: id }); });
  },
  again: () => { const d = UI.draft; UI.draft = null; if (!d) return; $('#toast').hidden = true; entry(d); if (d.raw) quickSync(); }
};
