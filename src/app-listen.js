/* Oberfläche Buchungen: Liste mit Filtern, mehrere ändern, Fixkosten, Gehalt. */
const FILT = {
  out: ['Ausgaben', t => !INCOME.includes(t.cat) && t.cat !== 'sparen'], fix: ['Fixkosten', t => t.rid && !INCOME.includes(t.cat) && t.cat !== 'sparen'], spent: ['Ohne Fixkosten', t => !t.rid && !INCOME.includes(t.cat) && t.cat !== 'sparen'],
  income: ['Einnahmen', t => INCOME.includes(t.cat)], saved: ['Gespart', t => t.cat === 'sparen'], tax: ['Absetzbar', t => !!taxOf(S, t)]
};
const signed = a => `<span class="a ${a > 0 ? 'pos' : ''}">${a > 0 && !HIDE ? '+' : ''}${zahl(a)}</span>`;
const rowRec = (r, sub) => `<li><button class="row" data-a="edit-rec" data-v="${r.id}">${tile(r.cat)}<span class="m"><b>${esc(r.name)}</b><small>${sub}</small></span>${signed(r.amount)}</button></li>`;
/* Steht beim Kauf: wie viel davon zurückkam. */
const gotNote = t => { const s = t.amount < 0 ? backSum(S, t.id) : 0; return !s ? '' : s >= -t.amount ? ', ganz zurück' : `, ${eur(s)} zurück`; };
const txSub = (t, date) => `${date ? `${dShort(t.date)}, ` : ''}${esc(CATS[t.cat])}${t.auto ? ', automatisch' : ''}${t.sp ? ', aufgeteilt' : ''}${t.of ? ', Geld zurück' : ''}${gotNote(t)}${backNote(t)}${t.lent ? `, ${eur(t.lent.v)} ${t.lent.got ? 'zurück' : 'offen'} von ${esc(t.lent.who)}` : ''}${span(t.bonus?.from, t.bonus?.to) ? `, für ${span(t.bonus.from, t.bonus.to)}` : ''}${t.acc ? `, ${esc(accName(t.acc))}` : ''}`;
const rowTx = (t, date) => `<li><button class="row" data-a="edit-tx" data-v="${t.id}">${tile(t.cat)}<span class="m"><b>${esc(t.note || CATS[t.cat])}</b><small>${txSub(t, date === true)}</small></span>${signed(t.amount)}</button></li>`;
const rowSel = t => `<li><label class="row"><input type="checkbox" class="on" data-sel="${t.id}" ${UI.sel.has(t.id) ? 'checked' : ''}><span class="m"><b>${esc(t.note || CATS[t.cat])}</b><small>${txSub(t)}</small></span>${signed(t.amount)}</label></li>`;
function listRows() {
  const q = norm(UI.q), s = summary(S, ymNow(), today()), f = FILT[UI.kind], hit = t => norm(`${t.note} ${CATS[t.cat]} ${t.lent?.who || ''} ${t.bonus ? `${BONUS[t.bonus.k].name} ${t.bonus.memo || ''}` : ''}`).includes(q) || plain(t.amount).includes(UI.q.trim());
  const l = (q ? S.tx.filter(hit) : s.tx).filter(t => (!f || f[1](t)) && (!UI.cat || t.cat === UI.cat) && (UI.acc === undefined || (t.acc || '') === UI.acc));
  const mv = UI.kind || UI.cat || UI.sel ? [] : S.moves.filter(m => (q ? norm(`umbuchung ${m.note} ${accName(m.from)} ${accName(m.to)}`).includes(q) || plain(m.amount).includes(UI.q.trim()) : m.date >= s.from && m.date <= s.to) && (UI.acc === undefined || [m.from || '', m.to || ''].includes(UI.acc)));
  return { q, l, mv };
}
function listHtml() {
  const { q, l, mv } = listRows(), sum = sumBy(l, t => t.amount), all = [...l, ...mv].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.c - a.c), days = {}, any = UI.kind || UI.cat || UI.acc !== undefined;
  for (const t of all.slice(0, 300)) (days[t.date] ||= []).push(t);
  if (!all.length) return `<p class="empty">${q || any ? 'Dazu gibt es keine Buchung.' : 'In diesem Monat ist noch nichts eingetragen.'}</p>`;
  const head = d => d === today() ? 'Heute' : d === addDays(today(), -1) ? 'Gestern' : q ? dLong(d) : dDay(d);
  return `<div class="hd"><p class="sub">${l.length} ${l.length === 1 ? 'Buchung' : 'Buchungen'}${q || any ? `, zusammen ${eur(sum)}` : ''}${q ? ', alle Monate' : ''}</p>${l.length ? `<button class="link" data-a="sel">${UI.sel ? 'Fertig' : 'Mehrere ändern'}</button>` : ''}</div>` + Object.entries(days).map(([d, ts]) => { const v = sumBy(ts.filter(t => !('to' in t)), t => t.amount); return `<p class="day"><span>${head(d)}</span><span>${v ? eur(v) : ''}</span></p><ul class="list">${ts.map(t => 'to' in t ? rowMove(t) : UI.sel ? rowSel(t) : rowTx(t)).join('')}</ul>`; }).join('') + (all.length > 300 ? '<p class="empty">Nur die neuesten 300 werden gezeigt. Such genauer, um ältere zu finden.</p>' : '');
}
/* Alle Filter stehen in einer Reihe: Art, Kategorie, Konto. */
function filterChips() {
  const cats = [...new Set(S.tx.map(t => t.cat))].filter(c => CATS[c]).sort((a, b) => CATS[a].localeCompare(CATS[b], 'de')), accs = accountsOf(S), kinds = Object.entries(FILT).filter(([k]) => k !== 'spent' || UI.kind === 'spent');
  return `<div class="chips" role="group" aria-label="Filter"><button data-a="kind" data-v="" aria-pressed="${!UI.kind && !UI.cat && UI.acc === undefined}">Alle</button>${kinds.map(([k, [t]]) => `<button data-a="kind" data-v="${k}" aria-pressed="${UI.kind === k}">${t}</button>`).join('')}
  <span class="pick ${UI.cat ? 'on' : ''}"><select id="fCat" aria-label="Kategorie"><option value="">Kategorie</option>${cats.map(c => `<option value="${c}" ${c === UI.cat ? 'selected' : ''}>${esc(CATS[c])}</option>`).join('')}</select></span>${accs.length ? `<span class="pick ${UI.acc !== undefined ? 'on' : ''}"><select id="fAcc" aria-label="Konto"><option value="-">Konto</option>${[['', 'Girokonto'], ...accs.map(a => [a.id, a.name])].map(([k, t]) => `<option value="${k}" ${k === UI.acc ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></span>` : ''}</div>`;
}
function vList() {
  const s = summary(S, ymNow(), today()), n = UI.sel?.size || 0, left = s.income - s.fix - s.spent - s.saved;
  return `${panel(`${monthHead('Buchungen')}${bill([{ k: 'in', t: 'Eingegangen', v: s.income, a: 'kind', w: 'income' }, { k: 'out', z: '−', t: 'Ausgegeben', v: s.fix + s.spent, a: 'kind', w: 'out' }, s.saved ? { k: 'saved', z: '−', t: 'Gespart', v: s.saved, a: 'kind', w: 'saved' } : null])}${hero(s.current ? 'Stand heute' : 'Unterm Strich', zahl(left), s.open.length && s.daysLeft ? `${s.open.length === 1 ? 'Eine feste Zahlung kommt' : `${s.open.length} feste Zahlungen kommen`} noch.` : '', left < 0)}`)}
  <section><input id="search" type="search" placeholder="Suchen in allen Monaten" aria-label="Suchen" value="${esc(UI.q)}">${filterChips()}<div id="res">${listHtml()}</div></section>
  ${UI.sel ? `<div class="selbar"><b>${n === 1 ? '1 ausgewählt' : `${n} ausgewählt`}</b><button class="btn sec" data-a="sel-all">Alle</button><button class="btn" data-a="sel-edit" ${n ? '' : 'disabled'}>Ändern</button></div>` : UI.q || UI.kind || UI.cat ? '' : `<button class="link mitte" data-a="scan">${ic('up')}<span>Kontoauszug oder Gehalt einlesen</span></button>`}`;
}
function selSheet() {
  const l = S.tx.filter(t => UI.sel.has(t.id)), acc = accountsOf(S).length, inc = l.filter(t => INCOME.includes(t.cat)).length, mix = inc && inc < l.length; F = { sel: 1 };
  sheet(nTx(l.length), `<form id="selF" class="f"><p class="sub">Zusammen ${eur(sumBy(l, t => t.amount))}. Was du hier nicht wählst, bleibt, wie es ist.</p>${mix ? '<p class="sub">Einnahmen und Ausgaben zusammen können keine gemeinsame Kategorie bekommen.</p><input type="hidden" name="cat" value="">' : `<label><span>Kategorie</span><select name="cat"><option value="">bleibt</option>${catOpts(!!inc)}</select></label>`}
  ${S.sets.length ? `<label><span>Projekt</span><select name="set"><option value="">bleibt</option><option value="-">keins</option>${S.sets.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}${acc ? `<label><span>Konto</span><select name="acc"><option value="?">bleibt</option>${accOpts('?')}</select></label>` : ''}<label><span>Text</span><input name="note" maxlength="80" autocomplete="off" placeholder="bleibt"></label>
  ${ERR}<button class="btn">Ändern</button><button type="button" class="btn del" data-a="sel-del">${nTx(l.length)} löschen</button></form>`);
}

/* ---- Fixkosten ---- */
const TYP = ['Miete|wohnen', 'Strom|wohnen', 'Internet|netz', 'Handyvertrag|netz', 'Rundfunkbeitrag|wohnen', 'Haftpflicht|vers', 'Kfz-Versicherung|vers', 'Deutschlandticket|mobil', 'Netflix|abos', 'Spotify|abos', 'Fitnessstudio|gesund'];
function vRec() {
  const T = today(), act = S.rec.filter(r => !r.until || r.until >= T), old = S.rec.filter(r => !act.includes(r)), sum = l => sumBy(l, perMonth), big = l => l.sort((a, b) => Math.abs(perMonth(b)) - Math.abs(perMonth(a)));
  const sub = r => { const c = cancelBy(r, T); return r.until ? `endet am ${dLong(r.until)}` : `${FREQ[r.freq]}, ${dShort(dueOn(r, r.next))}${r.once ? `, einmalig ${eur(Math.abs(r.once.a))}` : ''}${r.acc ? `, ${esc(accName(r.acc))}` : ''}${c && c.by >= T ? `<br>kündbar bis ${dShort(c.by)}` : ''}`; };
  const inc = act.filter(r => INCOME.includes(r.cat)), out = act.filter(r => !INCOME.includes(r.cat) && r.cat !== 'sparen'), sav = act.filter(r => r.cat === 'sparen'), fix = -sum(out), pay = sum(inc), sv = -sum(sav), have = new Set(S.rec.map(r => r.name));
  const grp = {}; for (const r of out) (grp[r.cat] ||= []).push(r); const cats = Object.entries(grp).map(([k, l]) => [k, l, -sum(l)]).sort((a, b) => b[2] - a[2]), left = pay - fix - sv;
  const block = (t, l) => l.length ? sec(t, `<ul class="list">${big(l).map(r => rowRec(r, sub(r))).join('')}</ul>`, `<span class="sub">${eur(Math.abs(sum(l)))} im Monat</span>`) : '';
  const recs = (l, z) => kurz(big([...l]).map(r => ({ v: z * perMonth(r), html: kid({ t: esc(r.name), v: z * perMonth(r), a: 'edit-rec', w: r.id }) })), 'r' + z + (l[0]?.cat === 'sparen' ? 's' : ''), 8);
  return `${panel(`${pageHead('Fixkosten')}${bill([
    { k: 'in', t: 'Kommt jeden Monat', v: pay, kids: recs(inc, 1) },
    ...cats.slice(0, cats.length > 6 ? 5 : 6).map(([k, l, v]) => ({ k: 'c-' + k, z: '−', t: esc(CATS[k]), v, kids: recs(l, -1) })),
    cats.length > 6 ? { k: 'rest', z: '−', t: `${cats.length - 5} weitere`, v: sumBy(cats.slice(5), c => c[2]), kids: cats.slice(5).map(([k, , v]) => kid({ t: esc(CATS[k]), v, a: 'cat', w: k })) } : null,
    sv ? { k: 'save', z: '−', t: 'Wird gespart', v: sv, kids: recs(sav, -1) } : null
  ])}${hero(left < 0 ? 'Fehlt' : 'Bleibt im Monat', zahl(left), fix ? `${pay > 0 ? `${pct(fix, pay)} gehen fest weg, ` : ''}${eur0(fix * 12)} im Jahr` : 'Alles, was regelmäßig abgeht. Die App trägt es selbst ein.', left < 0)}`)}
  ${deadlineBlock()}${block('Geht raus', out)}${block('Kommt rein', inc)}${block('Wird gespart', sav)}${aboBlock()}
  ${sec('Hinzufügen', `<div class="chips wrap">${S.rec.some(r => r.cat === 'gehalt') ? '' : '<button data-a="new-rec" data-v="Gehalt|gehalt">Gehalt</button>'}${TYP.filter(t => !have.has(t.split('|')[0])).map(t => `<button data-a="new-rec" data-v="${t}">${t.split('|')[0]}</button>`).join('')}<button data-a="new-rec" data-v="|">Etwas anderes</button></div>`)}
  ${old.length ? sec('Beendet', `<ul class="list">${old.map(r => rowRec(r, `beendet am ${dLong(r.until)}`)).join('')}</ul>`) : ''}`;
}

/* ---- Gehalt ---- */
/* Je Monat: eingelesene Abrechnung, sonst nur das, was auf dem Konto ankam. */
function payMonths(y) {
  return Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`).map(ym => { const p = S.pays[ym], tx = S.tx.filter(t => t.cat === 'gehalt' && (t.slip ? t.slip === ym : t.date.slice(0, 7) === ym)); return { ym, p, net: p ? p.out ?? p.net : sumBy(tx, t => t.amount) }; }).filter(m => m.p || m.net);
}
const PAYPARTS = [['Netto', p => p.net ?? p.out ?? 0], ['Lohnsteuer', p => (p.lst || 0) + (p.soli || 0)], ['Kirchensteuer', p => p.kist || 0], ['Rentenversicherung', p => p.rv || 0], ['Krankenversicherung', p => p.kv || 0], ['Pflegeversicherung', p => p.pv || 0], ['Arbeitslosenversicherung', p => p.av || 0]];
function vPay() {
  const T = today(), now = +T.slice(0, 4), y = UI.py ||= payMonths(now).length || !payMonths(now - 1).length ? now : now - 1, l = payMonths(y), sl = l.filter(m => m.p), last = l.at(-1), g = sumBy(sl, m => m.p.gross || 0), n = sumBy(sl, m => m.p.net ?? m.p.out ?? 0), max = Math.max(...l.map(m => Math.max(m.p?.gross || 0, m.net)), 1), years = [...new Set([...Object.keys(S.pays), ...S.tx.filter(t => t.cat === 'gehalt').map(t => t.date)].map(k => +k.slice(0, 4)))], rec = payRec(S);
  const parts = PAYPARTS.map(([t, f]) => [t, sumBy(sl, m => f(m.p))]), other = g - sumBy(parts, p => p[1]), bars = [...parts, ...(other > 100 ? [['Andere Abzüge', other]] : [])].filter(p => p[1] > 0);
  const head = pageHead(`Gehalt ${y}`, steps('pay-year', 'Jahr', y <= Math.min(now, ...years), y >= now)), nx = rec && y === now ? `das nächste am ${monthTo(dueOn(rec, rec.next))}` : '';
  /* Die letzte Abrechnung als Rechnung. Fehlen Angaben, geht der Rest in „Andere Abzüge“ auf. */
  const q = last?.p, cuts = q?.gross ? PAYPARTS.slice(1).map(([t, f]) => [t, f(q)]).filter(x => x[1]) : [], odd = q?.gross ? q.gross + (q.way || 0) - sumBy(cuts, x => x[1]) - last.net : 0, tax = ['Lohnsteuer', 'Kirchensteuer'], grp = l => l.map(([t, v]) => kid({ t, v }));
  const lines = q?.gross ? bill([{ k: 'gross', t: 'Brutto', v: q.gross }, q.way ? { k: 'way', z: '+', t: 'Zuschüsse ohne Steuer', v: q.way } : null, ...[['tax', 'Steuern', cuts.filter(c => tax.includes(c[0]))], ['sv', 'Sozialabgaben', cuts.filter(c => !tax.includes(c[0]))]].map(([k, t, l]) => l.length ? { k, z: '−', t, v: sumBy(l, x => x[1]), kids: grp(l) } : null), Math.abs(odd) > 1 ? { k: 'odd', z: odd > 0 ? '−' : '+', t: odd > 0 ? 'Andere Abzüge' : 'Anderes', v: Math.abs(odd) } : null]) : '';
  return `${panel(`${head}${last ? `<p class="sub">${monthOf(last.ym)}</p>${lines}${hero('Ausgezahlt', zahl(last.net), nx)}` : hero('Ausgezahlt', zahl(0), `Für ${y} ist noch kein Gehalt eingetragen.`)}`)}
  <button class="act" data-a="scan" data-v="lohn">${ic('up')}<span><b>Gehaltsabrechnung einlesen</b><small>PDF oder Foto, bleibt auf diesem Gerät</small></span></button>
  ${bars.length ? sec(`Brutto ${y}`, bars.map(([t, v]) => `<div class="bud"><div class="l"><b>${t}</b><span>${eur(v)}<small>${pct(v, g)}</small></span></div><div class="bar"><i style="width:${(v / g * 100).toFixed(1)}%"></i></div></div>`).join('') + `<p class="sub">Zusammen ${eur(g)} brutto und ${eur(n)} netto aus ${sl.length === 1 ? 'einer Abrechnung' : `${sl.length} Abrechnungen`} in ${y}.</p>`) : ''}
  ${l.length > 1 ? sec('Verlauf', `<div class="cols">${l.map(m => `<button data-a="${m.p ? 'slip' : 'kind-m'}" data-v="${m.ym}" aria-label="${mName(m.ym)}: ${m.p?.gross ? `brutto ${eur0(m.p.gross)}, ` : ''}ausgezahlt ${eur0(m.net)}"><span class="p">${m.p?.gross ? `<i class="c" style="height:${(m.p.gross / max * 100).toFixed(1)}%"></i>` : ''}<i style="height:${(m.net / max * 100).toFixed(1)}%"></i></span><span>${df({ month: 'short' })(m.ym + '-15').replace('.', '').slice(0, 3)}</span></button>`).join('')}</div><div class="key">${sl.length ? '<span><i class="c"></i>Brutto</span>' : ''}<span><i></i>Ausgezahlt</span></div>`) : ''}
  ${sec('Abrechnungen', `${l.length ? `<ul class="list">${[...l].reverse().map(m => `<li><button class="row" data-a="${m.p ? 'slip' : 'kind-m'}" data-v="${m.ym}">${tile(m.p ? 'tax' : 'gehalt')}<span class="m"><b>${mName(m.ym)}</b><small>${m.p ? `${eur(m.p.gross)} brutto` : 'ohne Abrechnung'}</small></span><span class="a">${eur(m.net)}</span></button></li>`).join('')}</ul>` : ''}<button class="btn sec" data-a="slip-new">Abrechnung selbst eintippen</button>${rec ? '' : '<button class="btn sec" data-a="new-rec" data-v="Gehalt|gehalt">Festes Gehalt eintragen</button>'}`)}${bonusBlock()}`;
}
function slipView(ym) {
  const p = S.pays[ym]; if (!p) return close(); const row = (t, v) => v ? sumRow(t, eur(v)) : '';
  sheet(`Gehalt ${mName(ym)}`, `<p class="big">${eur(p.out ?? p.net)}</p><p class="sub">ausgezahlt</p><ul class="sum gap">${row('Brutto', p.gross)}${PAYPARTS.slice(1).map(([t, f]) => row(`− ${t}`, f(p))).join('')}${row('Netto', p.net)}${row('Zuschüsse ohne Steuer', p.way)}${sumRow('Ausgezahlt', eur(p.out ?? p.net), { tot: 1 })}</ul>${p.one ? `<p class="sub gap">Im Brutto stecken ${eur(p.one)} Sonderzahlung.</p>` : ''}<button class="btn del" data-a="slip-del" data-v="${ym}">Abrechnung entfernen</button>`);
}

const A_LISTEN = {
  kind: v => { UI.kind = v; if (!v) { UI.cat = ''; delete UI.acc; } keepY(render); },
  'kind-m': v => goTo('list', { ym: v, kind: 'income' }),
  sel: () => { UI.sel = UI.sel ? null : new Set(); keepY(render); }, 'sel-all': () => { const l = listRows().l; UI.sel = new Set(l.every(t => UI.sel.has(t.id)) ? [] : l.map(t => t.id)); keepY(render); }, 'sel-edit': selSheet,
  'sel-del': (v, b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } const ids = UI.sel; UI.sel = null; close(); change(`${nTx(ids.size)} gelöscht`, () => { S.tx = S.tx.filter(t => !ids.has(t.id)); }); },
  'pay-year': v => { UI.py += +v; render(); }, slip: slipView,
  'slip-new': () => { SC = { files: [], items: [], bad: [], n: 1, at: 1, cur: { f: null, o: { kind: 'lohn', ym: null, extra: [], hand: true } } }; real(() => slipSheet(SC.cur.o)); }
};
const SUB_LISTEN = {
  selF: f => { const ids = UI.sel, cat = f.cat.value, set = f.set?.value || '', acc = f.acc ? f.acc.value : '?', note = f.note.value.trim(); if (!cat && !set && acc === '?' && !note) return showErr(f, 'Wähle, was sich ändern soll.'); UI.sel = null; close();
    const was = catsNow(S); change(`${nTx(ids.size)} geändert`, () => { for (const t of S.tx) if (ids.has(t.id)) { if (cat) { t.cat = cat; if (INCOME.includes(cat) && t.amount < 0) t.amount = -t.amount; } if (set) { if (set === '-') delete t.set; else t.set = set; } if (acc !== '?') { if (acc) t.acc = acc; else delete t.acc; } if (note) t.note = note; } alignBacks(S, was); }); }
};
/* Nach dem Zeichnen bleibt die Seite stehen, wo sie war. */
const keepY = fn => { const y = scrollY; fn(); scrollTo(0, y); };
