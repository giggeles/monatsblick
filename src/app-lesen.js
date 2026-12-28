/* Oberfläche zum Einlesen: Kontoauszug, Gehaltsabrechnung, Lohnsteuerbescheinigung. Gelesen wird in lesen.js, lohn.js und scan.js. */
let SC = null;
const SLIPDOC = 'Gehaltsabrechnungen', nTx = n => n === 1 ? '1 Buchung' : `${n} Buchungen`;
/* want: was erwartet wird. „lohn“, wenn der Knopf ausdrücklich eine Gehaltsabrechnung verlangt. */
let WANT = null;
const pickScan = want => { WANT = want || null; if (S.settings.demo && !PREVIEW) return toast('Das sind Beispieldaten. Tippe oben auf „Selbst starten“, dann kannst du einlesen.'); hold(); $('#scan').click(); };
const dSpan = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)}. bis ${dLong(b)}` : `${a.slice(0, 4) === b.slice(0, 4) ? df({ day: 'numeric', month: 'long' })(a) : dLong(a)} bis ${dLong(b)}`;

/* ---- Lesen ---- */
function scanSay(t, f) { const b = $('#scanBar'); if (!b) return; $('#scanT').textContent = t; b.style.width = Math.round(Math.max(.04, f) * 100) + '%'; }
async function scanFiles(files) {
  UI.ck = null; F = null; const me = SC = { want: WANT, files, items: [], bad: [], n: files.length, at: 0 };
  sheet('Einlesen', '<div class="scan" role="status"><p id="scanT">Datei wird geöffnet</p><div class="sbar"><i id="scanBar" style="width:4%"></i></div><p class="sub">Alles passiert auf diesem Gerät. Fotos brauchen ein paar Sekunden je Seite.</p></div>');
  for (const f of files) {
    try { for (const o of await readFile(f, today(), { want: me.want, say: (p, n, x) => SC === me && scanSay(n > 1 ? `Seite ${p} von ${n}` : p > 1 ? 'Schaut noch einmal genauer hin' : 'Text wird erkannt', n > 1 ? (p - 1 + x) / n : x) })) me.items.push({ o, f }); }
    catch (e) { me.bad.push({ f, why: ['lib', 'passwort', 'art', 'leer', 'unscharf'].includes(e.message) ? e.message : 'art' }); }
    if (SC !== me) return endOcr();
  }
  endOcr();
  /* Älteste zuerst, damit der neueste Kontostand zuletzt gilt. */
  me.items.sort((a, b) => String(a.o.to || a.o.ym || a.o.d || a.o.y) < String(b.o.to || b.o.ym || b.o.d || b.o.y) ? -1 : 1); me.n = me.items.length; scanNext();
}
const WHY = {
  lib: ['Kein Netz', 'Das Lesewerkzeug lädt die App beim ersten Mal nach. Verbinde dich kurz mit dem Internet und wähle die Datei noch einmal.'],
  art: ['Datei nicht lesbar', 'Es gehen PDF, CSV und Fotos. Vielleicht ist die Datei beschädigt.'],
  leer: ['Nichts erkannt', 'Die App versteht Kontoauszüge, Gehaltsabrechnungen, Lohnsteuerbescheinigungen, Wertpapierabrechnungen und Kassenbons. Bei Kontoauszügen klappt die CSV-Datei aus dem Online-Banking oft besser als das PDF.'],
  lohn: ['Abrechnung nicht erkannt', 'Auf dem Bild war keine Gehaltsabrechnung zu lesen. Fotografiere sie gerade von oben, bei hellem Licht und so nah, dass das Blatt das Bild füllt. Am genauesten ist das PDF.'],
  unscharf: ['Text nicht erkannt', 'Fotografiere gerade von oben, bei hellem Licht, sodass das Blatt das Bild füllt. Ein PDF ist immer genauer.']
};
function scanNext() {
  /* Zum Vergleichen mit der Datei sind die Beträge hier immer sichtbar, wie in den Eingabeblättern. */
  const me = SC; if (!me) return close();
  const it = me.items[me.at]; if (it) { me.at++; me.cur = it; return real(() => ({ konto: stmtSheet, lohn: slipSheet, bescheinigung: certSheet, trade: tradeScan, bon: bonSheet })[it.o.kind](it.o)); }
  const b = me.bad.shift(); if (!b) { SC = null; return close(); }
  if (b.why === 'passwort') { me.cur = b; F = { scan: 1 }; return sheet('Passwort der Datei', `<form id="scanPw" class="f"><p class="sub">${esc(b.f.name)} ist geschützt. Das Passwort kennt nur, wer dir die Datei geschickt hat, etwa dein Arbeitgeber. Die App merkt es sich nicht.</p><label><span>Passwort</span><input name="pw" type="password" autocomplete="off"></label>${ERR}<button class="btn">Öffnen</button></form>`); }
  if (me.want === 'lohn' && ['leer', 'unscharf'].includes(b.why)) b.why = 'lohn'; const again = me.want ? `data-v="${me.want}"` : '';
  sheet(WHY[b.why][0], `<p>${PREVIEW && b.why === 'lib' ? 'In dieser Vorschau gehen nur CSV-Dateien. PDF und Fotos liest die App auf deinem iPhone.' : WHY[b.why][1]}</p><p class="sub">${esc(b.f.name)}</p><button class="btn" data-a="scan" ${again}>Andere Datei wählen</button>${me.want === 'lohn' ? '<button class="btn sec" data-a="slip-new">Von Hand eintragen</button>' : ''}${me.bad.length ? '<button class="btn sec" data-a="scan-skip">Weiter</button>' : ''}`);
}
const headOf = () => SC.n > 1 ? `<p class="sub">${SC.at} von ${SC.n}</p>` : '';
const checkLine = (ok, t) => `<p class="prf ${ok === null ? '' : ok ? 'ok' : 'no'}">${ic(ok ? 'check' : 'eye')}<span>${t}</span></p>`;

/* ---- Kontoauszug ---- */
function stmtSheet(o) {
  const acc = SC.acc || null, rows = SC.rows = matchRows(S, o.rows, today(), acc), T = today(); F = { scan: 1 };
  const guess = acc ? null : guessOf(S, o), neu = rows.filter(r => r.st !== 'da'), ask = {}, inn = rows.filter(r => r.amount > 0), out = rows.filter(r => r.amount < 0), sum = l => Math.abs(l.reduce((a, r) => a + r.amount, 0)); for (const r of neu) if (!r.cat) (ask[norm(r.note)] ||= []).push(r);
  const opt = (r, none) => (none ? '<option value="">Bitte wählen</option>' : '') + (r.amount > 0 ? [...INCOME, ...EXPENSE] : EXPENSE).map(c => `<option value="${c}" ${c === r.cat ? 'selected' : ''}>${CATS[c]}</option>`).join('') + [null, ...accountsOf(S).map(a => a.id)].filter(k => k !== acc).map(k => `<option value=">${k || ''}" ${r.cat === '>' + (k || '') ? 'selected' : ''}>Umbuchung ${r.amount < 0 ? 'nach' : 'von'} ${esc(accName(k))}</option>`).join('');
  const name = r => `<input class="nm" data-i="${r.i}" aria-label="Name" maxlength="60" value="${esc(r.note)}">`, li = r => `<li class="imp" data-r="${r.i}"><input type="checkbox" class="on" data-i="${r.i}" ${r.on ? 'checked' : ''} aria-label="${esc(r.note)} übernehmen"><div class="m">${name(r)}${r.st === 'neu' ? `<div class="wh"><small>${dShort(r.date)}</small><select data-i="${r.i}" aria-label="Kategorie">${opt(r)}</select></div>${r.of ? `<small class="zu">${buyText(r)}</small>` : ''}` : `<small>${dShort(r.date)}${r.st === 'anders' ? `, bisher ${eur(S.tx.find(t => t.id === r.tx).amount)}` : r.st === 'plan' ? ', gehört zu deinen Fixkosten' : ''}</small>`}</div>${signed(r.amount)}</li>`;
  const asks = Object.values(ask).sort((a, b) => sum(b) - sum(a)), odd = neu.filter(r => r.st === 'anders'), rest = neu.filter(r => r.cat && r.st !== 'anders'), da = rows.filter(r => r.st === 'da'); SC.kat = rest.length > 6 ? kats(rest) : null;
  const proof = o.diff === 0 ? checkLine(true, `Geprüft: Alle Buchungen zusammen ergeben genau den Kontostand von ${eur(o.end)}.`) : o.diff ? checkLine(false, `Bis zum Kontostand auf dem Auszug fehlen ${eur(Math.abs(o.diff))}. Wahrscheinlich ist eine Buchung nicht richtig gelesen. Vergleiche kurz, dein Kontostand in der App bleibt unverändert.`) : checkLine(null, `Eingänge ${eur(sum(inn))}, Ausgänge ${eur(sum(out))}. ${o.ocr || !o.skipped && o.start === null && o.end === null ? 'Ein Kontostand zum Gegenprüfen steht nicht dabei.' : ''}`);
  sheet('Kontoauszug', `<form id="stmtF" class="f">${headOf()}<p><b>${dSpan(o.from, o.to)}</b><br><span class="sub">${nTx(rows.length)}, ${neu.length} neu${da.length ? `, ${da.length === 1 ? 'eine steht' : `${da.length} stehen`} schon drin` : ''}</span></p>${accountsOf(S).length ? `<label><span>Auszug von</span><select id="stmtAcc">${accOpts(acc)}</select></label>` : ''}${proof}
  ${asks.length ? `<section><h2>Kurz zuordnen</h2><p class="sub">Die App merkt sich deine Wahl. Was offen bleibt, landet unter Sonstiges.</p><ul class="list">${asks.map(l => `<li class="imp grp" data-r="${l[0].i}"><input type="checkbox" class="on" data-i="${l[0].i}" data-g="1" checked aria-label="${esc(l[0].note)} übernehmen"><div class="m">${name(l[0])}<div class="wh"><small>${l.length === 1 ? dShort(l[0].date) : `${l.length} Buchungen`}</small><select data-i="${l[0].i}" aria-label="Kategorie">${opt(l[0], true)}</select></div></div>${signed(l.reduce((a, r) => a + r.amount, 0))}</li>`).join('')}</ul></section>` : ''}
  ${odd.length ? `<section><h2>Betrag weicht ab</h2><p class="sub">Diese Buchungen stehen schon mit einem anderen Betrag drin. Mit Haken gilt der Betrag vom Auszug.</p><ul class="list">${odd.map(li).join('')}</ul></section>` : ''}
  ${rest.length ? `<section><h2>${asks.length ? 'Schon zugeordnet' : 'Neu'}</h2>${SC.kat ? `${SC.kat.map(k => `<details class="kat" data-k="${esc(k.key)}"><summary></summary><ul class="list">${k.l.map(li).join('')}</ul></details>`).join('')}` : `<ul class="list">${rest.map(li).join('')}</ul>`}</section>` : ''}
  ${da.length ? `<details ${neu.length ? '' : 'open'}><summary>Steht schon drin (${da.length})</summary><p class="sub">Diese Beträge gibt es in der App schon. Setz einen Haken, wenn es doch eine weitere Buchung ist.</p><ul class="list">${da.map(li).join('')}</ul></details>` : ''}
  ${o.skipped ? `<p class="sub">${o.skipped === 1 ? 'Eine Zeile' : `${o.skipped} Zeilen`} ausgelassen, weil sie noch nicht gebucht oder nicht in Euro sind.</p>` : ''}${guess ? `<label class="chk gap"><input type="checkbox" name="drop" checked><span class="t">„${START}“ mit ${eur(Math.abs(guess.amount))} entfernen. Das war nur eine Schätzung, jetzt sind die echten Buchungen da.</span></label>` : ''}${ERR}<button class="btn" id="stmtGo"></button></form>`);
  stmtCount();
}
/* Was fertig zugeordnet ist, steht nach Kategorien gebündelt. So passt auch ein voller Monat auf einen Bildschirm. Rückgaben und Einnahmen zuerst, danach nach Größe. */
const katOf = r => r.of ? '!back' : r.st === 'plan' ? '!plan' : r.cat[0] === '>' ? '!move' : r.cat, KATN = { '!back': ['Geld zurück', 'retour'], '!plan': ['Fixkosten', 'rec'], '!move': ['Umbuchungen', 'move'] };
function kats(rest) {
  const o = {}; for (const r of rest) (o[katOf(r)] ||= []).push(r); const rank = k => k === '!back' ? 0 : INCOME.includes(k) ? 1 : 2, sum = l => Math.abs(sumBy(l, r => r.amount));
  return Object.entries(o).map(([key, l]) => ({ key, l })).sort((a, b) => rank(a.key) - rank(b.key) || sum(b.l) - sum(a.l));
}
/* Überschrift einer Gruppe. Sie zählt, was gerade angehakt ist und noch in diese Kategorie gehört. */
function katSync() {
  for (const { key, l } of SC.kat || []) {
    const now = l.filter(r => r.on && (key[0] === '!' || r.cat === key)), n = [...new Set(now.map(r => r.note))], [t, k] = KATN[key] || [CATS[key], key], e = $(`.kat[data-k="${key}"]>summary`, D()); if (!e) continue;
    const html = `${tile(k)}<span class="m"><b>${esc(t)}${now.length > 1 ? ` (${now.length})` : ''}</b><small>${now.length ? esc(n.join(', ')) : 'nichts ausgewählt'}</small></span>${signed(sumBy(now, r => r.amount))}`; if (e.old !== html) { e.innerHTML = html; e.old = html; }
  }
}
/* Der Kauf hinter einer Rückgabe: schon gebucht oder auf demselben Auszug. */
const buyText = r => { const b = r.of.tx ? S.tx.find(t => t.id === r.of.tx) : SC.rows[r.of.row]; return `zum Kauf vom ${dShort(b.date)} über ${eur(-b.amount)}`; };
const groupOf = r => SC.rows.filter(x => x.st !== 'da' && !x.cat0 && norm(x.note0 ?? x.note) === norm(r.note0 ?? r.note));
function stmtCount() { katSync(); const n = SC.rows.filter(r => r.on).length, o = SC.cur.o, b = $('#stmtGo'); b.textContent = n ? `${nTx(n)} übernehmen` : o.end !== null && !o.diff && o.to >= (SC.acc ? S.assets.find(a => a.id === SC.acc).vals.reduce((m, v) => v.d > m ? v.d : m, '') : S.settings.balance?.date || '') ? 'Nur Kontostand übernehmen' : 'Fertig'; }
function stmtInput(t) {
  if (t.id === 'stmtAcc') { SC.acc = t.value || null; return real(() => stmtSheet(SC.cur.o)); }
  const r = SC.rows[+t.dataset.i]; if (!r) return; const li = t.closest('.imp'), l = li.classList.contains('grp') ? groupOf(r) : [r];
  if (t.classList.contains('on')) l.forEach(x => { x.on = t.checked; });
  else if (t.classList.contains('nm')) l.forEach(x => { x.note0 ??= x.note; x.note = t.value.trim() || x.note0; x.own = true; });
  else if (t.tagName === 'SELECT') {
    l.forEach(x => { x.cat = t.value || null; x.own = !!t.value; });
    /* Gleicher Name, gleiche Kategorie. */
    if (!li.classList.contains('grp')) for (const x of SC.rows) if (x !== r && x.st === 'neu' && norm(x.note) === norm(r.note) && x.amount > 0 === r.amount > 0) { x.cat = r.cat; x.own = true; const s = $(`.imp[data-r="${x.i}"] select`, D()); if (s) s.value = r.cat; }
  }
  stmtCount();
}
function stmtSave() {
  const { o } = SC.cur, rows = SC.rows, ym = periodOf(o.to, startOf(S)), n = rows.filter(r => r.on).length, acc = SC.acc || null, drop = $('#stmtF').drop?.checked ? guessOf(S, o)?.id : null;
  change(n ? `${nTx(n)} übernommen` : 'Gespeichert', () => { applyRows(S, o, rows, Date.now(), drop, acc); S.settings.imp = today(); }); goTo('list', { ym: ym === cur() ? null : ym }); scanNext();
}

/* ---- Gehaltsabrechnung ---- */
const SLIPF = [['gross', 'Brutto'], ['lst', 'Lohnsteuer'], ['kist', 'Kirchensteuer'], ['soli', 'Solidaritätszuschlag'], ['kv', 'Krankenkasse'], ['rv', 'Rente'], ['av', 'Arbeitslosigkeit'], ['pv', 'Pflege'], ['net', 'Netto']];
/* Kein Monat auf dem Bild: ab dem 15. der laufende, davor der vorige. Ist der schon eingelesen, der letzte freie davor. */
function slipGuess() { let k = today().slice(8) >= '15' ? today().slice(0, 7) : shiftMonth(today().slice(0, 7), -1); for (let i = 0; i < 6 && S.pays[k]; i++) k = shiftMonth(k, -1); return k; }
const SLIPN = Object.fromEntries([...SLIPF, ['out', 'Auszahlung']]);
/* Was die App nicht sicher weiß, sagt sie, statt es still einzusetzen. */
const slipAsk = o => [o.second ? `In der Datei steht noch eine zweite Abrechnung mit ${eur(o.second.out)} Auszahlung. Hier steht nur die erste. Hast du die zweite zusätzlich bekommen, trag sie danach als Einnahme ein.` : '', !o.hand && !o.ym ? 'Der Monat steht nicht auf dem Bild. Stimmt er so?' : '', o.miss?.length && !o.hand ? `Nicht lesbar: ${o.miss.map(k => SLIPN[k]).join(', ')}. Trag das bitte nach.` : '', o.open ? 'Die Auszahlung war nicht lesbar, hier steht dein Netto. Vergleiche sie mit dem Blatt.' : '', o.calc ? `${SLIPN[o.calc]} war nicht lesbar. ${eur(o[o.calc])} ergeben sich aus den übrigen Beträgen.` : ''].filter(Boolean).map(t => checkLine(null, t)).join('');
function slipSheet(o) {
  F = { scan: 1, on: o.extra.map(() => true) }; const last = !o.ym || !Object.keys(S.pays).some(k => k > o.ym), p = o.ym && o.gross && o.out ? slipPlan(S, o, today()) : null, m0 = o.ym || slipGuess(), months = Array.from({ length: 30 }, (_, i) => shiftMonth(today().slice(0, 7), 1 - i)); if (!months.includes(m0)) months.push(m0);
  sheet('Gehaltsabrechnung', `<form id="slipF" class="f">${headOf()}<div id="slipP"></div>${slipAsk(o)}
  <div class="two"><label><span>Monat</span><select name="ym">${months.map(k => `<option value="${k}" ${k === m0 ? 'selected' : ''}>${df({ month: 'short', year: 'numeric' })(k + '-15')}</option>`).join('')}</select></label>${moneyIn('out', 'Auszahlung in €', o.out)}</div>
  ${o.extra.length ? `<section><h2>Darin enthalten</h2><ul class="list">${o.extra.map((x, i) => `<li class="imp"><input type="checkbox" class="on" data-x="${i}" checked aria-label="${esc(x.name)}"><div class="m"><b>${esc(x.name)}</b><small>${BTAX[x.tax]}</small></div><span class="a">${eur(x.v)}${x.tax === 'lohn' ? '<small>brutto</small>' : ''}</span></li>`).join('')}</ul></section>` : ''}
  <details ${o.diff || o.hand || o.calc || o.miss?.length || o.diff === null ? 'open' : ''}><summary>Brutto und Abzüge</summary>${Array.from({ length: 5 }, (_, i) => `<div class="two">${SLIPF.slice(i * 2, i * 2 + 2).map(([k, t]) => moneyIn(k, t, o[k], 'keine')).join('')}</div>`).join('')}${o.after?.length ? `<p class="sub">Danach noch: ${o.after.map(x => `${esc(x.name)} ${eur(x.v)}`).join(', ')}.</p>` : ''}</details>
  <label class="chk gap"><input type="checkbox" name="book" checked><span class="t">Als Einnahme eintragen</span></label><label id="slipD"><span>Kommt an am</span><input name="date" type="date" value="${p?.date || onDay(m0, 28)}"></label><p class="calc" id="slipOut"></p>
  ${p?.rec && last ? `<label class="chk" id="slipR"><input type="checkbox" name="rec" ${p.parts.length ? '' : 'checked'}><span class="t"></span></label>` : ''}${o.hand ? '' : '<label class="chk"><input type="checkbox" name="keep" checked><span class="t">Datei bei den Steuerunterlagen aufheben</span></label>'}
  ${ERR}<button class="btn">${o.hand ? 'Speichern' : 'Übernehmen'}</button></form>`);
  slipSync();
}
/* Liest das Blatt zurück. Geänderte Beträge gelten, die Gegenprobe rechnet mit. */
function slipRead() {
  const f = $('#slipF'), o = SC.cur.o, s = { ...o, ym: f.ym.value, extra: o.extra.filter((x, i) => F.on[i]) }; let bad = false;
  for (const k of ['out', ...SLIPF.map(x => x[0])]) { const v = readAmt(f[k].value); if (Number.isNaN(v)) bad = true; else s[k] = v; }
  if (s.gross !== o.gross && o.tgross != null) s.tgross = o.tgross === o.gross ? s.gross : o.tgross; if (s.tgross === null) delete s.tgross;
  s.diff = s.gross && s.net ? s.gross - DUTY.reduce((a, k) => a + (s[k] || 0), 0) - s.net : null; return { s, bad };
}
function slipSync() {
  const f = $('#slipF'), { s, bad } = slipRead(), ok = !bad && s.gross && s.out; if (!ok) { $('#slipOut').hidden = true; $('#slipP').innerHTML = ''; return; }
  $('#slipP').innerHTML = s.diff === 0 ? checkLine(true, 'Geprüft: Brutto minus Abzüge ergibt genau das Netto.') : checkLine(false, s.diff === null ? 'Vergleiche die Beträge mit deiner Abrechnung.' : `Brutto minus Abzüge passt nicht zum Netto, der Unterschied sind ${eur(Math.abs(s.diff))}. Vergleiche die Beträge mit deiner Abrechnung.`);
  const had = S.pays[s.ym], swap = had && (had.out !== s.out || had.gross !== s.gross); if (swap) $('#slipP').innerHTML += checkLine(false, `Für ${mName(s.ym)} ist schon eine Abrechnung mit ${eur(had.out)} Auszahlung gespeichert. „Übernehmen“ ersetzt sie samt Buchung. Kommt diese hier zusätzlich, trag ihre Auszahlung stattdessen als Einnahme ein.`);
  const p = slipPlan(S, s, today()), l = [[p.tx?.note || p.rec?.name || 'Gehalt', p.base], ...p.parts.map(x => [x.name, x.amount])]; $('#slipD').hidden = !!p.tx || !f.book.checked; if (!F.dated) f.date.value = p.date;
  $('#slipOut').hidden = !f.book.checked; $('#slipOut').innerHTML = S.pays[s.ym]?.out === s.out && S.tx.some(t => t.slip === s.ym) ? 'Diese Abrechnung ist schon eingelesen. Noch einmal übernehmen bucht nichts doppelt.' : p.tx && l.length === 1 && p.tx.amount === p.base ? `Dein Gehalt vom ${dShort(p.tx.date)} steht schon mit ${eur(p.base)} drin.` : `${p.tx ? `Deine Buchung vom ${dShort(p.tx.date)} bekommt den genauen Betrag` : 'Wird eingetragen'}: ${l.map(([n, v]) => `${esc(n)} <b>${eur(v)}</b>`).join(', ')}.${p.parts.some(x => x.tax === 'lohn') ? ' Das Netto der Sonderzahlung ist aus deinem normalen Gehalt abgeleitet.' : ''}`;
  const r = $('#slipR'); if (r) { r.hidden = !p.rec || p.rec.amount === p.base; $('.t', r).textContent = `Künftig mit ${eur(p.base)} Gehalt rechnen`; if (r.hidden) f.rec.checked = false; }
}
async function keepFile(name, y) {
  const { f } = SC.cur; try { const d = await shrink(f), id = uid(); if (!DOCTYPES.includes(d.type)) return null; await docs.put(id, d); navigator.storage?.persist?.(); return { id, name, y }; } catch { return null; }
}
const addDoc = d => { if (d) { const o = Y(d.y); (o.docs ||= []).push({ id: d.id, name: d.name }); } };
async function slipSave(f) {
  const { s, bad } = slipRead(), date = f.date.value; if (bad || !s.gross || !s.out) return showErr(f, bad ? 'Prüfe die Beträge, zum Beispiel 3.750 oder 454,20.' : `Trag noch ${!s.gross ? 'das Brutto' : 'die Auszahlung'} ein.`); if (f.book.checked && !validIso(date)) return showErr(f, 'Wähle ein Datum.');
  const o = { book: f.book.checked, rec: f.rec?.checked, date: F.dated ? date : null }, had = !!S.pays[s.ym], y = +s.ym.slice(0, 4), keep = !!f.keep?.checked, d = keep && !had ? await keepFile(SLIPDOC, y) : null, lost = keep && !had && !d; if (!SC) return; UI.py = y;
  const pay = o.book && slipPlan(S, s, today()).base;
  change(`${pay ? `Gehalt ${eur(pay)} für ${mName(s.ym)} eingetragen` : `Abrechnung ${mName(s.ym)} übernommen`}${lost && !PREVIEW ? ', die Datei ließ sich nicht speichern' : ''}`, () => { applySlip(S, s, o, today()); addDoc(d); }); scanNext();
}
/* ---- Lohnsteuerbescheinigung ---- */
function certSheet(o) {
  const l = S.tax.years[o.y]?.pay, two = l && !l.month && l.gross !== o.gross, row = (t, v) => v ? `<li><span>${t}</span><span>${eur(v)}</span></li>` : ''; F = { scan: 1 };
  sheet(`Lohnsteuerbescheinigung ${o.y}`, `<form id="certF" class="f">${headOf()}<ul class="calcl">${row('Brutto', o.gross)}${row('Lohnsteuer', o.lst)}${row('Solidaritätszuschlag', o.soli)}${row('Kirchensteuer', o.kist)}${row('Rente', o.rv)}${row('Krankenkasse', o.kv)}${row('Pflege', o.pv)}${row('Arbeitslosigkeit', o.av)}${row('Zuschuss zum Arbeitsweg', o.way)}${row('Ersatzleistungen', o.subst)}</ul><p class="sub">Vergleiche die Beträge kurz mit der Bescheinigung. Ändern kannst du sie unter Steuer, Lohn.</p>
  ${two ? '<label class="chk"><input type="checkbox" name="plus"><span class="t">Zur vorhandenen Bescheinigung dazuzählen, zum Beispiel bei zwei Arbeitgebern</span></label>' : ''}<label class="chk"><input type="checkbox" name="keep" checked><span class="t">Datei bei den Steuerunterlagen aufheben</span></label>${ERR}<button class="btn">Übernehmen</button></form>`);
}
async function certSave(f) {
  const { o } = SC.cur, plus = f.plus?.checked, d = f.keep.checked ? await keepFile('Lohnsteuerbescheinigung', o.y) : null; if (!SC) return; const { kind, y, ocr, ...v } = o;
  change(`Lohn ${y} übernommen`, () => { const old = S.tax.years[y]?.pay, p = { month: false, ...v }; if (plus) for (const k in v) if (old[k] != null || v[k] != null) p[k] = (old[k] || 0) + (v[k] || 0); Y(y).pay = p; addDoc(d); }); UI.ty = Math.max(firstTaxYear, y); UI.tab = 'tax'; render(); scanNext();
}

/* ---- Kassenbon: das normale Blatt, schon ausgefüllt. Das Foto hängt als Beleg daran. ---- */
function bonSheet(o) {
  const cat = guessCat(o.note, S.rules), old = S.tx.find(t => t.amount === -o.v && !(t.docs || []).length && Math.abs(daysBetween(t.date, o.d)) <= 4), { f } = SC.cur;
  entry({ note: o.note, amount: o.v, date: o.d, cat: cat && !INCOME.includes(cat) ? cat : 'sonst', filled: 1, scan: 1, touched: { amount: 1, date: 1, cat: cat ? 1 : 0 }, lead: `${headOf()}<p>Vom Kassenbon gelesen. ${o.sure && o.dated ? 'Schau kurz drüber.' : o.dated ? 'Vergleiche den Betrag mit dem Bon.' : 'Vergleiche Betrag und Datum mit dem Bon.'}</p>${old ? `<p class="gap"><b>${esc(old.note || CATS[old.cat])}</b> über ${eur(o.v)} vom ${dShort(old.date)} steht schon drin.</p><button type="button" class="btn sec" data-a="bon-att" data-v="${old.id}">Nur das Foto dort anhängen</button>` : ''}` });
  const me = F; bonDoc(f).then(d => { if (d && F === me) { F.docs = [...(F.docs || []), d]; drawDocs(); } });
}
async function bonDoc(f) { try { const d = await shrink(f), id = uid(); if (!DOCTYPES.includes(d.type)) return null; await docs.put(id, d); return { id, name: 'Kassenbon' }; } catch { return null; } }

/* ---- An anderen Stellen ---- */
const slipList = y => { const l = Object.keys(S.pays).filter(k => k.slice(0, 4) === String(y)).sort(); return `<section class="slips"><button type="button" class="btn sec" data-a="scan" data-v="lohn">Gehaltsabrechnung einlesen</button>${l.length ? `<ul class="list">${l.map(k => `<li class="pair"><span class="m"><b>${mName(k)}</b><small>${eur(S.pays[k].gross)} brutto, ${eur(S.pays[k].out)} ausgezahlt</small></span><button type="button" class="link" data-a="slip-del" data-v="${k}">Entfernen</button></li>`).join('')}</ul><p class="sub">Damit rechnet die App. Fehlende Monate zählen wie der letzte normale Monat.</p>` : ''}</section>`; };
const scanSettings = () => `<p class="sub">Die App erkennt selbst, was es ist. Gelesen wird auf diesem Gerät, keine Datei verlässt es.</p><ul class="news"><li><b>Kontoauszug</b> als CSV, PDF oder Foto</li><li><b>Gehaltsabrechnung</b> und Lohnsteuerbescheinigung</li><li><b>Wertpapierabrechnung</b>, also Kauf, Verkauf oder Dividende</li><li><b>Kassenbon</b> als Foto</li></ul><button class="btn" data-a="scan">Datei oder Foto wählen</button>
  <section><h2>Mehrere eintragen</h2><p class="sub">Eine Zeile je Zahlung, zum Beispiel aus deinen Notizen.</p><button class="btn sec" data-a="lines">Zeilen einfügen</button></section>
  <details><summary>So kommst du an die Dateien</summary><ol><li>Öffne deine Banking-App oder das Online-Banking und lade den <b>Kontoauszug als PDF</b> oder die <b>Umsätze als CSV</b>.</li><li>Tippe auf <b>Teilen</b> und dann auf <b>In Dateien sichern</b>.</li><li>Komm hierher zurück, tippe auf <b>Datei oder Foto wählen</b> und nimm die Datei. Mehrere auf einmal gehen auch.</li></ol><p class="sub">Kontoauszüge hebt die App nicht auf, Lohnunterlagen nur, wenn du es willst.</p></details>`;

const A_LESEN = { scan: v => pickScan(v), 'scan-skip': () => scanNext(),
  'bon-att': async v => { const d = F.docs?.find(x => x.name === 'Kassenbon') || await bonDoc(SC.cur.f); if (!d) return toast('Das Foto ließ sich nicht speichern.'); close(); change('Foto angehängt', () => { const t = S.tx.find(t => t.id === v); if (t) t.docs = [...(t.docs || []), d]; }); scanNext(); }, 'slip-del': k => { close(); change('Abrechnung entfernt, die Buchungen bleiben', () => { delete S.pays[k]; }); } };
const SUB_LESEN = {
  stmtF: () => stmtSave(), slipF: f => slipSave(f), certF: f => certSave(f),
  scanPw: async f => { const b = SC.cur, me = SC; $('.btn', f).disabled = true; try { for (const o of await readFile(b.f, today(), { want: me.want, password: f.pw.value })) me.items.push({ o, f: b.f }); me.n = me.items.length; endOcr(); if (SC === me) scanNext(); } catch (e) { if (SC !== me) return; if (e.message === 'passwort') { $('.btn', f).disabled = false; showErr(f, 'Das Passwort passt nicht.'); } else { me.bad.unshift({ f: b.f, why: WHY[e.message] ? e.message : 'art' }); scanNext(); } } }
};
/* Eingaben in den Blättern. true heißt: erledigt. */
function lesenInput(t) {
  if (t.form?.id === 'stmtF') { stmtInput(t); return true; }
  if (t.form?.id === 'slipF') { if (t.dataset.x) F.on[+t.dataset.x] = t.checked; if (t.name === 'date') F.dated = 1; real(slipSync); return true; }
  return false;
}
