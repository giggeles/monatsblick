/* Oberfläche: weitere Konten, Bargeld und Umbuchungen, dazu Kündigung und Fristen. Gerechnet wird in core.js, vermoegen.js und vertrag.js. */
const accName = id => !id ? 'Girokonto' : S.assets.find(a => a.id === id)?.name || 'Gelöschtes Konto';
const accBal = id => id ? assetValue(S, S.assets.find(a => a.id === id), today()) : balanceNow(S, today());
/* Auswahl des Kontos. Ein aufgelöstes Konto bleibt wählbar, solange die Buchung noch daran hängt. */
const accOpts = (v, more = []) => [['', 'Girokonto'], ...accountsOf(S).map(a => [a.id, a.name]), ...more, ...(v && !accountsOf(S).some(a => a.id === v) && !more.some(m => m[0] === v) ? [[v, accName(v)]] : [])].map(([k, t]) => `<option value="${k}" ${k === (v || '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
const accField = () => F.goal || F.mode === 'extra' || (!accountsOf(S).length && !F.obj?.acc) ? '' : `<label><span>Konto</span><select name="acc">${accOpts(F.obj ? F.obj.acc : F.acc)}</select></label>`;
const wdField = () => `<label><span>Fällt der Tag auf ein Wochenende oder einen Feiertag</span><select name="wd">${[['', 'bleibt das Datum gleich'], ['vor', 'kommt das Geld davor'], ['nach', 'kommt das Geld danach']].map(([k, t]) => `<option value="${k}" ${k === (F.obj?.wd || '') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
/* Schlüsselwort „bar“ und das zuletzt benutzte Konto, solange niemand selbst gewählt hat. */
function accSync(f, w) { if (f?.acc && F.mode === 'new' && !F.touched.acc) f.acc.value = w?.acc || lastAcc(S, f.note.value) || F.acc || ''; }

/* ---- Umbuchen ---- */
const NEWACC = { '+bar': ['bar', 'Bargeld'], '+tag': ['tag', 'Tagesgeld'] };
function moveSheet(id, amount) {
  const m = S.moves.find(m => m.id === id), have = accountsOf(S), more = Object.entries(NEWACC).filter(([, [k]]) => !have.some(a => a.kind === k)).map(([v, [, n]]) => [v, `${n}, neu anlegen`]), first = have.find(a => a.kind === 'bar') || have[0];
  F = { move: id }; sheet(m ? 'Umbuchung' : 'Umbuchen', `<form id="moveF" class="f" novalidate><p class="sub">Zwischen deinen eigenen Konten, zum Beispiel wenn du Bargeld abhebst. Das zählt weder als Ausgabe noch als Einnahme.</p>
  <div class="two"><label><span>Betrag in €</span><input class="amt" name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${m || amount ? plain(m?.amount || amount) : ''}"></label><label><span>Datum</span><input name="date" type="date" value="${m?.date || today()}"></label></div>
  <label><span>Von</span><select name="from">${accOpts(m?.from, more)}</select></label><label><span>Nach</span><select name="to">${accOpts(m ? m.to : first?.id || '+bar', more)}</select></label>
  <label><span>Notiz, freiwillig</span><input name="note" autocomplete="off" maxlength="80" value="${esc(m?.note)}"></label>${ERR}<button class="btn">Speichern</button>${m ? '<button type="button" class="btn del" data-a="move-del">Löschen</button>' : ''}</form>`);
  if (!m && !amount) $('#moveF').amount.focus();
}
const rowMove = m => `<li><button class="row" data-a="move" data-v="${m.id}">${tile('move', 'stein')}<span class="m"><b>${esc(m.note || 'Umbuchung')}</b><small>${esc(accName(m.from))} nach ${esc(accName(m.to))}</small></span><span class="a">${eur(UI.acc !== undefined && (m.from || '') === UI.acc ? -m.amount : m.amount)}</span></button></li>`;
const accChips = () => !accountsOf(S).length ? '' : `<div class="chips" role="group" aria-label="Konto">${[[undefined, 'Alle Konten'], ['', 'Girokonto'], ...accountsOf(S).map(a => [a.id, a.name])].map(([k, t]) => `<button data-a="acc" ${k === undefined ? '' : `data-v="${k}"`} aria-pressed="${UI.acc === k}">${esc(t)}${k === undefined || accBal(k) === null ? '' : `<small>${eur0(accBal(k))}</small>`}</button>`).join('')}</div>`;

/* ---- Kündigen ---- */
function cancelSheet(id) {
  const r = S.rec.find(r => r.id === id), c = cancelBy(r, today()), end = c && c.by >= today() ? c.end : ''; F = { rec: id };
  sheet('Kündigung', `<form id="cancelF" class="f" novalidate>${/miet|wohnung/i.test(r.name) ? '<p class="calc">Einen Mietvertrag kannst du nur auf Papier und mit deiner Unterschrift kündigen, nicht per E-Mail.</p>' : `<p class="sub">Für die meisten Verträge reicht eine E-Mail. Viele Anbieter haben auf ihrer Website auch einen Kündigungsknopf.${c && end ? ` Letzter Tag für die Kündigung ist der ${dLong(c.by)}.` : ''}</p>`}
  <label><span>Dein Name</span><input name="who" autocomplete="off" maxlength="80" value="${esc(S.me?.name)}"></label><label><span>Deine Adresse, freiwillig</span><textarea name="addr" rows="2" maxlength="200" class="low">${esc(S.me?.addr)}</textarea></label>
  <div class="two"><label><span>Kundennummer</span><input name="no" autocomplete="off" maxlength="60" value="${esc(r.no)}"></label><label><span>Endet am</span><input type="date" name="end" value="${end}"></label></div>
  <p class="brief" id="brief"></p>${ERR}<button class="btn">${navigator.share ? 'Text teilen' : 'Text kopieren'}</button><button type="button" class="btn sec" data-a="cancel-done">Ich habe gekündigt</button><p class="sub gap">Damit trägt die App nach dem Ende nichts mehr ein.</p></form>`);
  briefSync();
}
const cancelRead = f => ({ name: f.who.value.trim(), addr: f.addr.value.trim(), no: f.no.value.trim(), end: validIso(f.end.value) ? f.end.value : '' });
const briefSync = () => { $('#brief').textContent = cancelText(S.rec.find(r => r.id === F.rec), cancelRead($('#cancelF')), today()); };
const cancelKeep = o => { S.me = o.name || o.addr ? { name: o.name, addr: o.addr } : null; S.rec.find(r => r.id === F.rec).no = o.no || null; };
function deadlineBlock() {
  const T = today(), l = deadlines(S, T); if (!l.length) return '';
  return `<section><div class="hd"><h2>Kündigungsfristen</h2></div><ul class="list">${l.map(x => `<li><button class="row" data-a="cancel" data-v="${x.r.id}">${dw(x.by)}<span class="m"><b>${esc(x.r.name)}</b><small>läuft bis ${dLong(x.end)}</small></span>${ic('r')}</button></li>`).join('')}</ul>${PREVIEW ? '' : `<button class="btn sec" data-a="ics">In den Kalender übernehmen</button><p class="sub">Dein Kalender erinnert dich dann zwei Wochen und zwei Tage vorher, auch wenn du die App nicht öffnest. In den Terminen steht nur der Name des Vertrags, kein Betrag.</p>`}</section>`;
}

const A_KONTEN = {
  move: v => moveSheet(v), 'move-new': () => { const f = $('#entry'), a = f && parseAmount(f.amount.value); UI.ck = null; moveSheet(null, a || 0); },
  'move-del': () => { const id = F.move; close(); change('Umbuchung gelöscht', () => { S.moves = S.moves.filter(m => m.id !== id); }); },
  acc: v => { UI.acc = v; const y = scrollY; render(); scrollTo(0, y); },
  cancel: v => cancelSheet(v || F.obj.id),
  'cancel-done': () => { const f = $('#cancelF'), o = cancelRead(f), id = F.rec; if (!o.end) { showErr(f, 'Trag ein, an welchem Tag der Vertrag endet.'); return f.end.focus(); } change(`Gekündigt zum ${dLong(o.end)}`, () => { cancelKeep(o); S.rec.find(r => r.id === id).until = o.end; }); close(); },
  ics: () => give('kuendigungsfristen.ics', icsOf(deadlines(S, today())), 'text/calendar')
};
const SUB_KONTEN = {
  moveF: f => {
    const a = parseAmount(f.amount.value), date = f.date.value, id = F.move; let from = f.from.value, to = f.to.value;
    const err = !a ? 'Gib einen Betrag ein, zum Beispiel 50.' : !validIso(date) || date < '2000-01-01' ? 'Wähle ein Datum.' : from === to ? 'Wähle zwei verschiedene Konten.' : ''; if (err) return showErr(f, err);
    const made = [from, to].filter(v => NEWACC[v]).map(v => NEWACC[v][1]);
    close(); change(made.length ? `Umgebucht. ${made.join(' und ')} beginnt bei 0 €, den echten Stand trägst du unter Vermögen ein.` : 'Umgebucht', () => {
      const real = v => { if (!NEWACC[v]) return v || null; const [kind, name] = NEWACC[v], n = { id: uid(), kind, name, feed: null, qty: null, rate: null, vals: [{ d: date < today() ? date : today(), v: 0, t: 0 }] }; S.assets.push(n); return n.id; };
      const v = { date, amount: a, from: real(from), to: real(to), note: f.note.value.trim() }, m = S.moves.find(m => m.id === id);
      if (m) Object.assign(m, v); else S.moves.push({ id: uid(), c: Date.now(), ...v });
    });
  },
  cancelF: async f => {
    const o = cancelRead(f), r = S.rec.find(r => r.id === F.rec), text = cancelText(r, o, today()); if (!o.name) return showErr(f, 'Trag deinen Namen ein, sonst weiß der Anbieter nicht, wer kündigt.');
    cancelKeep(o); save(); hold();
    if (navigator.share) { try { await navigator.share({ title: `Kündigung ${r.name}`, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); toast('Text kopiert'); } catch { getSelection().selectAllChildren($('#brief')); toast('Der Text ist markiert, du kannst ihn jetzt kopieren.'); }
  }
};
