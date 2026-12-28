/* Oberfläche Steuer. Rechnet nichts selbst, das macht steuer.js. */
const taxNow = () => { const y = +today().slice(0, 4); return today().slice(5) < '08-01' && y - 1 >= firstTaxYear && !S.tax.years[y - 1]?.done ? y - 1 : y; };
const taxY = () => UI.ty || taxNow();
const Y = y => S.tax.years[y] ||= {};
const infoRow = (k, f, t, sub, val, a, v = '') => `<li><button class="row" data-a="${a}" data-v="${v}">${tile(k, f)}<span class="m"><b>${t}</b><small>${sub}</small></span>${val ? `<span class="a">${val}</span>` : ic('r')}</button></li>`;
const DOCKINDS = ['Lohnsteuerbescheinigung', 'Gehaltsabrechnungen', 'Steuerbescheinigung der Bank', 'Nebenkostenabrechnung', 'Zuwendungsbestätigung', 'Beiträge der Krankenkasse'];
const PREVNOTE = 'In dieser Vorschau geht das nicht, in der App schon.';
const lineOf = (k, y) => y === 2025 && TAX[k].line ? `Zeile ${TAX[k].line}` : '';
/* Bis wann? Pflicht gilt nur für manche, freiwillig gehen vier Jahre. */
const deadline = (r, T) => r.p.pflicht && T <= r.p.pflicht ? `Abgeben bis ${dLong(r.p.pflicht)}, freiwillig bis Ende ${r.p.frei.slice(0, 4)}` : T <= r.p.frei ? `Freiwillig abgeben bis ${dLong(r.p.frei)}` : 'Die Frist ist vorbei';
const step = (n, t, ok, html, more = '') => `<section><div class="hd"><h2 class="step ${ok ? 'ok' : ''}"><i>${ok ? ic('check') : n}</i>${t}</h2>${more}</div>${html}</section>`;
const taxSub = (k, r) => r.items[k].some(i => i.open) ? 'Arbeitskosten fehlen noch' : k === 'oepnv' && !r.way.useTick ? 'Entfernungspauschale ist höher' : k === 'vorsorge' && r.otherLost ? 'wirkt sich nicht mehr aus' : k === 'krankheit' && r.pay ? (r.burden ? `${eur0(r.burden)} über der Belastungsgrenze` : `wirkt erst ab ${eur0(r.own)}`) : k === 'telefon' ? '20 Prozent, höchstens 20 € im Monat' : `${r.items[k].length} ${r.items[k].length === 1 ? 'Buchung' : 'Buchungen'}`;

function vTax() {
  const T = today(), y = taxY(), r = taxYear(S, y), ask = taxAsk(S, y), rec = S.tax.years[y] || {}, pay = r.pay, d = r.days, back = r.refund, sum = r.sum, K = capFor(S, y), qs = openQs(S, y, r), q = rec.q || {};
  const wk = r.wk + r.union, W = r.p.wk, rows = Object.keys(TAX).filter(k => r.items[k]), house = r.house + r.party, have = new Set((rec.docs || []).map(x => x.name)), max = Math.max(wk, W) * 1.08, paid = pay ? pay.lst + pay.soli + pay.kist : 0;
  /* Mit Ja beantwortet, aber noch ohne Betrag. */
  const todo = FRAGEN.filter(([k]) => q[k] === 1 && !r.items[k] && !(k === 'weg' && d) && !(k === 'auswaerts' && r.trips.length) && !(k === 'kapital' && K)), n = FRAGEN.length - qs.length, early = Array.from({ length: +T.slice(0, 4) - firstTaxYear + 1 }, (_, i) => +T.slice(0, 4) - i).filter(j => j !== y);
  /* Schon bezahlt minus Steuer laut Schätzung. Die Werte im zweiten Posten sind dieselben wie unter „So rechnet die App“. */
  const rows0 = () => {
    const cap = r.cap || 0, due = paid + cap - back, [a, b, c] = ganz([paid, -due, cap]), k = (t, v, z = '') => kid({ t: z ? `${z} ${t}` : t, v, fmt: zahl0 }), m = (t, v) => v ? k(t, v, '−') : '';
    return bill([{ k: 'paid', t: 'Schon bezahlt', v: a, kids: [k('Lohnsteuer', pay.lst), pay.soli ? k('Solidaritätszuschlag', pay.soli) : '', pay.kist ? k('Kirchensteuer', pay.kist) : ''] },
      { k: 'due', z: '−', t: `Steuer für ${y}`, sub: 'geschätzt', v: -b, kids: [k('Brutto', pay.gross), m(r.wkPlus ? 'Werbungskosten' : 'Werbungskosten, Pauschbetrag', r.wkUsed), m('Rentenversicherung', r.pension), m('Kranken- und Pflegeversicherung', r.care), m('Sonderausgaben und Spenden', r.special), m('Krankheitskosten', r.burden), k('Zu versteuern', r.zve, '='), k('Einkommensteuer darauf', r.tariff), m('Handwerker, Haushalt, Partei', house), r.soli ? k('Solidaritätszuschlag', r.soli, '+') : '', r.kist ? k('Kirchensteuer', r.kist, '+') : ''], more: '<button class="link" data-a="tax-calc">So rechnet die App</button>' },
      c ? { k: 'cap', z: zv(c), t: 'Kapitalertragsteuer', v: Math.abs(c) } : null], zahl0) + hero(back >= 0 ? 'Erstattung' : 'Nachzahlung', zahl0(Math.abs(back)), `${rec.done ? 'Die Erklärung ist abgegeben.' : `geschätzt${pay.final ? '' : ', Lohn hochgerechnet'}`}`, back < 0) + say(rec.done ? '' : `${deadline(r, T)}.`);
  };
  return `${panel(`${yearHead('Steuer ' + y, y, 'tax-year', firstTaxYear, +T.slice(0, 4))}${pay ? rows0() : hero('Für den Beruf absetzbar', zahl0(wk), 'Mit deinem Lohn schätzt die App, wie viel du zurückbekommst.')}`)}
  ${r.p.prov ? `<p class="note">Für ${y} rechnet die App noch mit den Werten von ${lastTaxYear}.</p>` : ''}
  ${ask.length ? `<section class="todo">${ask.slice(0, 3).map(q => `<div class="hint"><div class="m">${tile('tax')}<p><b>${esc(q.note)}</b>, ${q.n === 1 ? '' : `${q.n} Buchungen, `}${eur0(q.sum)}. ${TAXQ[q.k]}</p></div><div class="acts"><button class="do" data-a="tax-yes" data-v="${esc(q.key)}" data-k="${q.k}">Ja</button><button class="do" data-a="tax-yes" data-v="${esc(q.key)}" data-k="">Nein</button></div></div>`).join('')}${ask.length > 3 ? `<p class="sub">Danach noch ${ask.length - 3}. Die App merkt sich die Antwort.</p>` : ''}</section>` : ''}
  ${step(1, 'Lohn eintragen', !!pay, `<ul class="list">${infoRow('gehalt', '', 'Lohn', pay ? (pay.final ? 'aus der Lohnsteuerbescheinigung' : pay.slips ? `aus ${pay.slips.months === 1 ? 'einer Gehaltsabrechnung' : `${pay.slips.months} Gehaltsabrechnungen`}${pay.slips.open ? ' hochgerechnet' : ''}` : pay.extra ? 'hochgerechnet, mit Sonderzahlungen' : 'hochgerechnet aus einer Monatsabrechnung') : 'Abrechnung einlesen oder drei Zahlen abtippen', pay ? eur0(pay.gross) : '', 'tax-pay')}</ul>`)}
  ${step(2, 'Kurze Fragen beantworten', !qs.length, `${qs.length ? `<button class="act" data-a="tax-ask">${ic('help')}<span><b>${n ? `Noch ${qs.length === 1 ? 'eine Frage' : `${qs.length} Fragen`}` : `${qs.length} kurze Fragen`}</b><small>Ja oder Nein, dauert etwa zwei Minuten</small></span></button>` : ''}
  <ul class="list gap">${todo.map(([k]) => infoRow(k === 'weg' ? 'mobil' : k === 'auswaerts' ? 'reisen' : TAXLOOK[k][0], 'rot', k === 'weg' ? 'Arbeitsweg und Homeoffice' : k === 'auswaerts' ? 'Auswärts gearbeitet oder gelernt' : TAX[k].name, 'Betrag fehlt noch', '', 'tax-do', k)).join('')}
  ${d ? infoRow('mobil', '', 'Arbeitsweg und Homeoffice', `${d.office} Fahrten, ${d.ho} Tage Homeoffice${r.way.back ? `, ${eur0(r.way.back)} erstattet` : ''}`, eur0(r.way.val + r.ho), 'tax-way') : q.weg === 1 ? '' : infoRow('mobil', '', 'Arbeitsweg und Homeoffice', 'einmal eintragen, die Tage zählt die App', '', 'tax-way')}
  ${r.trips.length ? infoRow('reisen', '', 'Auswärts gearbeitet oder gelernt', `${r.trips.length} ${r.trips.length === 1 ? 'Eintrag' : 'Einträge'}`, eur0(r.tripSum), 'tax-trips') : ''}
  ${rows.map(k => infoRow(...TAXLOOK[k], TAX[k].name, taxSub(k, r), eur0(sum[k]), 'tax-cat', k)).join('')}
  ${K ? infoRow('trend', '', 'Zinsen und Depot', r.capOwn ? 'Günstigerprüfung lohnt sich' : K.gain <= r.p.saver ? `unter ${eur0(r.p.saver)}, steuerfrei` : 'über dem Pauschbetrag', eur0(K.gain), 'kap-y', y) : ''}</ul>
  <div class="bud gap"><div class="l"><b>Werbungskosten</b><span>${eur0(wk)}</span></div><div class="bar"><i style="width:${Math.min(100, wk / max * 100)}%"></i><u style="left:${W / max * 100}%"></u></div><small class="sub">${r.wkPlus > 0 ? `${eur0(r.wkPlus)} mehr als der Pauschbetrag von ${eur0(W)}` : `Ab ${eur0(W)} wirkt jeder weitere Euro. Es fehlen ${eur0(W - wk)}.`}</small></div>
  ${house ? `<p class="sub">Handwerker, Haushalt und Partei senken deine Steuer direkt um ${eur0(house)}.</p>` : ''}<button class="btn sec" data-a="tax-add">Betrag nur für die Steuer eintragen</button><p class="sub">Zum Beispiel aus der Nebenkostenabrechnung, oder bezahlt, bevor du die App hattest. Aus deinen Buchungen erkennt die App das meiste selbst.</p>`, n && qs.length ? `<span class="sub">${n} von ${FRAGEN.length}</span>` : qs.length ? '' : '<button class="link" data-a="tax-ask">Ändern</button>')}
  ${step(3, 'Abgeben', rec.done, `<p class="sub">Senden kannst du die Erklärung nur bei Mein ELSTER. Hier bekommst du alle Werte in der passenden Reihenfolge.</p>
  <button class="btn" data-a="tax-elster">Ausfüllhilfe für ELSTER</button><button class="btn sec" data-a="tax-zip">Steuermappe speichern</button><p class="sub">Die Steuermappe ist nicht verschlüsselt, damit du sie weitergeben kannst. Verschicke sie nur an Menschen, denen du vertraust.</p>
  <details><summary>Unterlagen (${have.size} von ${DOCKINDS.length})</summary><ul class="list">${DOCKINDS.map(n => infoRow(have.has(n) ? 'check' : 'cam', have.has(n) ? 'gut' : '', n, have.has(n) ? 'gespeichert' : 'Foto oder PDF hinzufügen', '', 'doc-year', n)).join('')}${(rec.docs || []).filter(x => !DOCKINDS.includes(x.name)).map(x => infoRow('check', '', esc(x.name), 'gespeichert', '', 'doc-view', x.id)).join('')}</ul>
  <button class="btn sec" data-a="doc-year" data-v="">Andere Unterlage hinzufügen</button>${r.noDoc ? `<p class="sub">${r.noDoc} ${r.noDoc === 1 ? 'absetzbare Buchung hat' : 'absetzbare Buchungen haben'} noch keinen Beleg.</p>` : ''}</details>
  <label class="chk"><input type="checkbox" id="taxDone" ${rec.done ? 'checked' : ''}><span class="t">Erklärung ist abgegeben</span></label>`)}
  ${pages([['pie', 'Kapitalerträge', 'kap'], ['gehalt', 'Gehalt', 'pay']])}
  ${sec('Andere Jahre', `<ul class="list">${early.map(j => { const x = taxYear(S, j), done = S.tax.years[j]?.done, left = daysBetween(T, x.p.frei), old = left < 0; return `<li><button class="row" data-a="tax-open" data-v="${j}" ${old ? 'disabled' : ''}><span class="m"><b>${j}</b><small class="${!done && !old && left <= 60 ? 'neg' : ''}">${done ? 'abgegeben' : j === +T.slice(0, 4) ? 'läuft noch' : old ? 'nicht mehr möglich' : x.p.pflicht && T <= x.p.pflicht ? `mit Abgabepflicht bis ${dLong(x.p.pflicht)}` : `freiwillig noch bis ${dLong(x.p.frei)}`}</small></span>${x.pay ? `<span class="a">${eur0(x.refund)}</span>` : ic('r')}</button></li>`; }).join('')}</ul>${PREVIEW ? '' : '<button class="btn sec" data-a="ics-tax">Fristen in den Kalender übernehmen</button>'}`)}
  <p class="sub gap">Schätzung für eine Einzelperson ohne Kinder. Das ist keine Steuerberatung, verbindlich ist nur dein Steuerbescheid.</p>`;
}
const TAXLOOK = { arbeitsmittel: ['work', ''], fortbildung: ['bildung', ''], oepnv: ['mobil', ''], reise: ['reisen', ''], telefon: ['netz', ''], verband: ['people', ''], bewerbung: ['tax', ''], umzug: ['wohnen', ''], zweit: ['wohnen', ''], konto: ['gehalt', ''], steuerhilfe: ['tax', ''], wkrest: ['sonst', ''], spende: ['gesund', ''], partei: ['people', ''], basisrente: ['vers', ''], vorsorge: ['vers', ''], riester: ['vers', ''], krankheit: ['gesund', ''], haushalt: ['wohnen', ''], handwerk: ['work', ''], kapital: ['trend', ''], uebung: ['people', ''] };
/* Alle Fragen auf einem Blatt. Jede Antwort ist sofort gespeichert. */
function askSheet() {
  const y = taxY(), r = taxYear(S, y), open = new Set(openQs(S, y, r).map(q => q.k)), q = S.tax.years[y]?.q || {}, top = D().open && F?.ask ? D().scrollTop : 0; F = { ask: 1 };
  sheet(`Fragen für ${y}`, `<p class="sub">Tippe Ja oder Nein. Was die App schon aus deinen Buchungen weiß, ist abgehakt.</p>${FRAGEN.map(([k, t, s]) => `<div class="ask"><p>${t}${s ? `<small>${s}</small>` : ''}</p>${!open.has(k) && q[k] == null ? `<span class="tile good">${ic('check')}</span>` : `<div class="seg"><button data-a="tax-q" data-v="${k}" data-k="1" aria-pressed="${q[k] === 1}">Ja</button><button data-a="tax-q" data-v="${k}" data-k="0" aria-pressed="${q[k] === 0}">Nein</button></div>`}</div>`).join('')}<button class="btn" data-a="close">Fertig</button><p class="sub gap">Zu jedem Ja trägst du danach nur noch den Betrag ein.</p>`); D().scrollTop = top;
}

/* ---- Eingabeblätter ---- */
const moneyIn = (n, t, v, ph = '0,00') => `<label><span>${t}</span><input class="amt" name="${n}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${v ? plain(v) : ''}"></label>`;
const numIn = (n, t, v, ph = '0') => `<label><span>${t}</span><input name="${n}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${v ?? ''}"></label>`;
const ERR = '<p class="err" role="alert" hidden></p>', readNum = s => { s = s.trim().replace(',', '.'); return s === '' ? null : /^\d+(\.\d+)?$/.test(s) ? +s : NaN; }, readAmt = s => s.trim() === '' ? null : /^0+([.,]0*)?$/.test(s.trim()) ? 0 : parseAmount(s) ?? NaN;

function paySheet(month) {
  const y = taxY(), l = S.tax.years[y]?.pay || {}, bon = bonusYear(S, y).gross, m = month ?? (l.gross ? !!l.month : y >= +today().slice(0, 4)), z = (n, t) => m ? t : `${t} (Zeile ${n})`, v = k => !!l.month === m ? l[k] : null, val = k => v(k) || null;
  F = { payMonth: m };
  const slips = Object.keys(S.pays).some(k => +k.slice(0, 4) === y);
  sheet(`Lohn ${y}`, `${slipList(y)}${slips ? `<details class="hand" ${month != null || (l.gross && !l.month) ? 'open' : ''}><summary>Selbst eintippen</summary><p class="sub">Die Lohnsteuerbescheinigung unter „Ganzes Jahr“ geht vor. Eine Monatsabrechnung von Hand zählt nur, wenn keine eingelesen ist.</p>` : ''}<form id="payF" class="f"><div class="seg"><button type="button" data-a="tax-paymode" data-v="1" aria-pressed="${m}">Monatsabrechnung</button><button type="button" data-a="tax-paymode" data-v="" aria-pressed="${!m}">Ganzes Jahr</button></div>
  <p class="sub gap">${m ? 'Nimm eine normale Gehaltsabrechnung. Die App rechnet sie aufs Jahr hoch.' : 'Die Lohnsteuerbescheinigung bekommst du bis Ende Februar vom Arbeitgeber. Hattest du mehrere, trag die Summen ein.'}</p>
  ${moneyIn('gross', z('3', 'Brutto in €'), val('gross'))}<div class="two">${moneyIn('lst', z('4', 'Lohnsteuer'), val('lst'))}${moneyIn('kist', z('6', 'Kirchensteuer'), val('kist'), 'keine')}</div>
  ${m ? `<div class="two">${numIn('n', 'Monate im Jahr', v('n') ?? 12)}${moneyIn('extra', 'Sonderzahlungen, brutto', val('extra'), bon ? `erfasst ${shy(Math.round(bon / 100) * 100)}` : 'keine')}</div><p class="sub gap">Was du unter „Sonderzahlungen“ einträgst, zählt die App hier von selbst mit.</p>` : ''}
  <details ${!m || ['rv', 'kv', 'pv', 'av', 'soli'].some(k => v(k) != null && v(k)) ? 'open' : ''}><summary>Sozialabgaben${m ? ', sonst schätzt die App sie' : ''}</summary>
  <div class="two">${moneyIn('rv', z('23a', 'Rente'), val('rv'), 'geschätzt')}${moneyIn('kv', z('25', 'Krankenkasse'), val('kv'), 'geschätzt')}</div><div class="two">${moneyIn('pv', z('26', 'Pflege'), val('pv'), 'geschätzt')}${moneyIn('av', z('27', 'Arbeitslosigkeit'), val('av'), 'geschätzt')}</div>${moneyIn('soli', z('5', 'Solidaritätszuschlag'), val('soli'), 'keiner')}</details>
  ${m ? '' : `<details ${v('way') || v('subst') ? 'open' : ''}><summary>Seltener: Zuschüsse und Ersatzleistungen</summary>${moneyIn('way', 'Zuschuss zum Arbeitsweg (Zeile 17 und 18)', val('way'), 'keiner')}${moneyIn('subst', 'Kurzarbeitergeld, Elterngeld, Krankengeld (Zeile 15)', val('subst'), 'keine')}</details>`}
  ${ERR}<button class="btn">Speichern</button>${l.gross ? '<button type="button" class="btn del" data-a="tax-payclear">Lohn entfernen</button>' : ''}</form>${slips ? '</details>' : ''}`);
}
function waySheet() {
  const y = taxY(), own = !!S.tax.years[y]?.way, w = wayOf(S, y) || { km: '', car: true, days: [1, 2, 3, 4, 5], ho: 0, off: 30, land: '', from: '', until: '' }, o = S.tax.years[y] || {}, inY = d => d?.slice(0, 4) === String(y) ? d : '', from = o.from || inY(w.from), until = o.until || inY(w.until), p = taxParams(y);
  sheet(`Arbeitsweg ${y}`, `<form id="wayF" class="f"><div class="two">${numIn('km', 'Einfache Strecke in km', w.km === '' ? '' : String(w.km).replace('.', ','), 'z. B. 18')}<label><span>Womit?</span><select name="car"><option value="1" ${w.car ? 'selected' : ''}>Auto</option><option value="" ${w.car ? '' : 'selected'}>Bahn, Rad, zu Fuß</option></select></label></div>
  <fieldset><legend>Deine Arbeitstage</legend><div class="days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="d${d}" ${w.days.includes(d) ? 'checked' : ''}><span>${['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d]}</span></label>`).join('')}</div></fieldset>
  <div class="two">${numIn('ho', 'Homeoffice, Tage je Woche', String(w.ho).replace('.', ','))}${numIn('off', 'Urlaubstage im Jahr', w.off)}</div>
  <div class="two">${numIn('ill', `Krankheitstage ${y}`, o.ill || '', '0')}<label><span>Bundesland</span><select name="land"><option value="">bitte wählen</option>${Object.entries(LAENDER).map(([k, t]) => `<option value="${k}" ${k === w.land ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <p class="calc" id="wayOut"></p>
  <details ${from || until || own || o.office != null || o.ho != null ? 'open' : ''}><summary>Genauer eintragen</summary><div class="two"><label><span>${y} gearbeitet ab</span><input type="date" name="from" min="${y}-01-01" max="${y}-12-31" value="${from}"></label><label><span>bis</span><input type="date" name="until" min="${y}-01-01" max="${y}-12-31" value="${until}"></label></div><div class="two">${numIn('office', `Fahrten ${y}, gezählt`, o.office ?? '', 'automatisch')}${numIn('hoN', `Homeoffice ${y}, gezählt`, o.ho ?? '', 'automatisch')}</div><label class="chk gap"><input type="checkbox" name="only" ${own ? 'checked' : ''}><span class="t">Dieser Arbeitsweg gilt nur für ${y}</span></label></details>
  <p class="sub gap">Feiertage und Tage, die du auswärts einträgst, zieht die App selbst ab. Homeoffice zählt ${y} mit ${dec(p.ho / 100)} € am Tag, höchstens ${p.hoDays} Tage.</p>${ERR}<button class="btn">Speichern</button></form>`);
  wayPreview();
}
/* w ist der Arbeitsweg, o gilt nur für dieses Jahr. Ein Beginn oder Ende aus einem anderen Jahr bleibt stehen. */
function readWay(f) {
  const y = String(taxY()), old = wayOf(S, y) || {}, n = k => readNum(f[k].value), day = k => validIso(f[k].value) ? f[k].value : '', keep = k => old[k] && old[k].slice(0, 4) !== y ? old[k] : '';
  const w = { km: n('km') ?? 0, car: !!f.car.value, days: [0, 1, 2, 3, 4, 5, 6].filter(d => f['d' + d].checked), ho: n('ho') ?? 0, off: n('off') ?? 0, land: f.land.value, from: keep('from'), until: keep('until') }, o = { ill: n('ill') ?? 0, office: n('office'), ho: n('hoN'), from: day('from'), until: day('until') };
  /* Wer die Stelle in diesem Jahr begonnen hat, war davor nicht dort. Das gilt auch für die anderen Jahre. */
  for (const k of ['from', 'until']) if (old[k]?.slice(0, 4) === y) { w[k] = o[k]; o[k] = ''; }
  const bad = [o.from || w.from, o.until || w.until], err = [w.km, w.ho, w.off, o.ill, o.office ?? 0, o.ho ?? 0].some(Number.isNaN) ? 'Prüfe die Zahlen, zum Beispiel 18 oder 18,5.' : !w.days.length ? 'Wähle mindestens einen Arbeitstag.' : w.ho > w.days.length ? 'Mehr Homeoffice-Tage als Arbeitstage geht nicht.' : [f.from.value, f.until.value].some(v => v && v.slice(0, 4) !== y) ? `Trag hier nur Tage aus ${y} ein.` : bad[0] && bad[1] && bad[0] > bad[1] ? 'Das Ende liegt vor dem Anfang.' : !w.land ? 'Wähle dein Bundesland, damit die Feiertage stimmen.' : '';
  return { w, o, err, only: f.only.checked };
}
function wayPreview() {
  const f = $('#wayF'), { w, o, err } = readWay(f), y = taxY(), p = taxParams(y);
  if (err) { $('#wayOut').textContent = w.land ? err : 'Mit Bundesland zählt die App deine Tage.'; return; }
  const s = { ...S, tax: { ...S.tax, years: { ...S.tax.years, [y]: { ...S.tax.years[y], ...o, way: w } } } }, d = workDays(s, y), c = wayCost(w.km, d.office, p);
  $('#wayOut').innerHTML = `<b>${eur(Math.min(c, w.car ? Infinity : FLAT.notCar) + Math.min(d.ho, p.hoDays) * p.ho)}</b> für ${y}: ${d.office} Fahrten und ${d.ho} Tage Homeoffice`;
}
function tripsSheet() {
  const y = taxY(), r = taxYear(S, y);
  sheet('Auswärts', `<p class="sub">Dienstreisen, Schulungen und beim dualen Studium oder in der Ausbildung auch Fahrten zur Hochschule oder Berufsschule. Dafür zählen Hin- und Rückweg mit 30 Cent je Kilometer.</p>
  ${r.trips.length ? `<ul class="list">${r.trips.map(({ t, sum }) => infoRow('reisen', '', esc(t.name), `${t.multi ? `${t.n} Tage` : t.n === 1 ? '1 Tagesfahrt' : `${t.n} Tagesfahrten`} ab ${dShort(t.date)}`, eur(sum), 'tax-trip', t.id)).join('')}</ul>` : ''}<button class="btn" data-a="tax-trip">Eintrag hinzufügen</button>`);
}
function tripSheet(id, draft) {
  const y = taxY(), t = draft || S.tax.trips.find(t => t.id === id) || { name: '', date: y === +today().slice(0, 4) ? today() : `${y}-01-01`, n: 1, km: '', multi: false, long: true };
  F = { trip: id, multi: !!t.multi };
  sheet(id ? 'Eintrag ändern' : 'Auswärts eintragen', `<form id="tripF" class="f"><label><span>Wohin oder wofür?</span><input name="what" maxlength="80" autocomplete="off" value="${esc(t.name)}" placeholder="z. B. Hochschule, Theoriephase"></label>
  <div class="seg"><button type="button" data-a="tax-multi" data-v="" aria-pressed="${!t.multi}">Tagesfahrten</button><button type="button" data-a="tax-multi" data-v="1" aria-pressed="${!!t.multi}">Mit Übernachtung</button></div>
  <div class="two"><label><span>${t.multi ? 'Beginn' : 'Erster Tag'}</span><input type="date" name="date" value="${t.date}"></label>${numIn('n', t.multi ? 'Tage insgesamt' : 'Anzahl der Fahrten', t.n || '', '1')}</div>
  <div class="two">${numIn('km', 'Einfache Strecke in km', t.km === '' ? '' : String(t.km).replace('.', ','), '0 bei Bahn')}${moneyIn('other', 'Tickets, Hotel in €', t.other, 'keine')}</div>
  ${t.multi ? '' : `<label class="chk"><input type="checkbox" name="long" ${t.long ? 'checked' : ''}><span class="t">Länger als 8 Stunden von zu Hause weg</span></label>`}
  ${moneyIn('back', 'Vom Arbeitgeber erstattet', t.back, 'nichts')}<p class="calc" id="tripOut"></p>
  <p class="sub gap">Kilometer gelten fürs eigene Auto. Bei Bahn trag 0 km und den Ticketpreis ein. Verpflegung gibt es am selben Ort meist nur in den ersten drei Monaten.</p>${ERR}<button class="btn">Speichern</button>${id ? '<button type="button" class="btn del" data-a="tax-tripdel">Löschen</button>' : ''}</form>`);
  tripPreview();
}
function readTrip(f) {
  const n = readNum(f.n.value), t = { name: f.what.value.trim(), date: f.date.value, n: n ?? 1, km: readNum(f.km.value) ?? 0, multi: F.multi, long: F.multi || f.long.checked, other: readAmt(f.other.value) || 0, back: readAmt(f.back.value) || 0 };
  const err = !validIso(t.date) ? 'Wähle ein Datum.' : !Number.isInteger(t.n) || t.n < 1 || t.n > 366 ? 'Gib eine ganze Anzahl ein, zum Beispiel 12.' : Number.isNaN(t.km) || t.km > 20000 || [f.other, f.back].some(i => Number.isNaN(readAmt(i.value))) ? 'Prüfe Strecke und Beträge.' : '';
  return { t, err };
}
function tripPreview() { const { t, err } = readTrip($('#tripF')); const c = err ? null : tripCost(t); $('#tripOut').innerHTML = c ? `<b>${eur(c.sum)}</b>: Fahrt ${eur0(c.drive)}, Verpflegung ${eur0(c.meal)}${c.other ? `, Kosten ${eur0(c.other)}` : ''}` : err; }
function capSheet() {
  const y = taxY(), c = S.tax.years[y]?.cap || {}, own = capSum(S, y), book = own.ev.length ? own.base : taxYear(S, y).sum.kapital, saver = eur0(saverOf(y));
  sheet(`Zinsen und Depot ${y}`, `<form id="capF" class="f"><p class="sub">Die Zahlen stehen in der Steuerbescheinigung deiner Bank oder deines Brokers. Bei mehreren trag die Summe ein.</p>
  ${moneyIn('gain', 'Kapitalerträge in €', c.gain, book ? shy(book) : '0,00')}${moneyIn('tax', 'Einbehaltene Kapitalertragsteuer und Soli', c.tax, own.tax ? shy(own.tax) : 'keine')}
  <label class="chk"><input type="checkbox" name="abroad" ${c.abroad ? 'checked' : ''}><span class="t">Ein Teil kommt aus dem Ausland, ohne Steuerabzug</span></label>
  <p class="sub gap">${own.ev.length ? 'Grau steht, was die App aus deinen Umsätzen gerechnet hat. Deine Angabe geht vor. ' : ''}Bis ${saver} im Jahr sind Erträge steuerfrei. Darüber prüft die App, ob dein eigener Steuersatz unter 25 Prozent liegt. Dann lohnt sich die Günstigerprüfung.</p>${ERR}<button class="btn">Speichern</button></form>`);
}
function taxCatSheet(k) {
  const y = taxY(), r = taxYear(S, y), l = [...(r.items[k] || [])].sort((a, b) => a.t.date < b.t.date ? 1 : -1);
  sheet(TAX[k].name, `<p class="sub">${TAX[k].hint}</p><ul class="list">${l.map(({ t, x, v, open }) => `<li><button class="row" data-a="${S.tax.extra.includes(t) ? 'edit-extra' : 'edit-tx'}" data-v="${t.id}"><span class="m"><b>${esc(t.note || CATS[t.cat] || TAX[k].name)}</b><small>${dLong(t.date)}${x.share != null && x.share < 100 ? `, ${x.share} Prozent` : ''}${x.years > 1 && -t.amount > FLAT.gwg ? `, verteilt auf ${x.years} Jahre` : ''}${open ? ', Arbeitskosten fehlen' : ''}${t.docs?.length ? ', mit Beleg' : ''}</small></span><span class="a">${eur(v)}</span></button></li>`).join('')}</ul>`);
}
function calcSheet() {
  const y = taxY(), r = taxYear(S, y), p = r.pay, L = (t, v, b) => `<li class="${b ? 'sumrow' : ''}"><span>${t}</span><span>${v}</span></li>`, m = v => '−' + eur0(v);
  sheet(`So rechnet die App`, `<ul class="calcl">${L('Brutto', eur0(p.gross))}${L('Werbungskosten' + (r.wkPlus ? '' : ', Pauschbetrag'), m(r.wkUsed))}${L('Rentenversicherung', m(r.pension))}${L('Kranken- und Pflegeversicherung', m(r.care))}${L('Sonderausgaben, Spenden, Kirchensteuer', m(r.special))}${r.burden ? L('Krankheitskosten über der Grenze', m(r.burden)) : ''}${L('Zu versteuern', eur0(r.zve), 1)}
  ${L('Einkommensteuer laut Tarif', eur0(r.tariff))}${r.house ? L('Handwerker und Haushalt', m(r.house)) : ''}${r.party ? L('Partei', m(r.party)) : ''}${r.soli ? L('Solidaritätszuschlag', eur0(r.soli)) : ''}${r.kist ? L('Kirchensteuer', eur0(r.kist)) : ''}${L('Schon einbehalten', m(p.lst + p.soli + p.kist))}${r.cap ? L('Kapitalertragsteuer', r.cap > 0 ? m(r.cap) : eur0(-r.cap)) : ''}${L(r.refund >= 0 ? 'Erstattung' : 'Nachzahlung', eur0(Math.abs(r.refund)), 1)}</ul>
  <p class="sub gap">Jeder weitere absetzbare Euro${r.wkPlus > 0 ? '' : ' über dem Pauschbetrag'} spart dir etwa ${Math.round(r.marginal * 100)} Cent.${p.guessed ? ' Die Sozialabgaben sind geschätzt, trag für ein genaueres Ergebnis die Werte aus deiner Abrechnung ein.' : ''}${p.final ? '' : ' Der Lohn ist hochgerechnet.'}${!p.final && bonusYear(S, y).est ? ' Das Brutto deiner Sonderzahlungen ist aus dem Auszahlungsbetrag geschätzt.' : ''}${r.way.back ? ` Beim Arbeitsweg sind ${eur0(r.way.back)} abgezogen, die dir der Arbeitgeber erstattet hat.` : ''}</p>`);
}

/* ---- Ausfüllhilfe und Steuermappe: gleiche Quelle, damit beide dasselbe sagen ---- */
function elster(y) {
  const r = taxYear(S, y), l = S.tax.years[y]?.pay, w = wayOf(S, y), d = r.days, s = r.sum, out = [], c = capFor(S, y), e = plain, put = (t, note, rows) => { rows = rows.filter(x => x && x[1] !== '' && x[1] != null); if (rows.length) out.push({ t, note, rows }); }, m = (n, v, line = '') => v ? [n, e(v), line, 1] : null, bon = bonusYear(S, y);
  if (l && r.pay.final) put('Lohn (Anlage N)', 'Mein ELSTER kann diese Werte mit dem Belegabruf selbst einsetzen. Vergleiche sie dann nur.', [m('Bruttoarbeitslohn', l.gross, 'Bescheinigung Zeile 3'), m('Lohnsteuer', l.lst, 'Bescheinigung Zeile 4'), m('Solidaritätszuschlag', l.soli, 'Bescheinigung Zeile 5'), m('Kirchensteuer', l.kist, 'Bescheinigung Zeile 6')]);
  else out.push({ t: 'Lohn (Anlage N)', note: `Trag unter „Lohn“ deine Lohnsteuerbescheinigung ein.${`${y + 1}-03-01` > today() ? ' Sie kommt bis Ende Februar.' : ''}`, rows: [] });
  put('Sonderzahlungen', 'Nur zum Vergleich: Im Bruttoarbeitslohn der Bescheinigung ist das schon enthalten, trag es nicht noch einmal ein.', bon.list.filter(x => x.t.bonus.tax === 'lohn').map(x => m(`${esc(x.t.note || BONUS[x.t.bonus.k].name)}, ${dShort(x.t.date)}`, x.gross || x.t.amount, x.gross ? (x.est ? 'Brutto, geschätzt' : 'Brutto') : 'ausgezahlt')));
  const z = y === 2025;
  if (w && d) { put('Arbeitsweg (Anlage N)', '', [['Arbeitstage je Woche', String(w.days.length)], ['Urlaubs- und Krankheitstage', String(d.off + d.ill)], ['Tage mit Fahrt zur Arbeit', String(d.office), z ? 'Zeile 27 bis 50' : ''], w.km ? ['Einfache Entfernung in km', String(Math.floor(w.km))] : null, [w.car ? 'Davon mit eigenem Auto in km' : 'Davon Bahn, Rad, zu Fuß in km', String(Math.floor(w.km))], r.way.useTick ? m('Kosten für Bus und Bahn', s.oepnv) : null, m('Vom Arbeitgeber erstattet', r.way.back, 'Bescheinigung Zeile 17 und 18')]);
    put('Homeoffice (Anlage N)', 'Tage ohne Fahrt zur Arbeit.', [d.ho ? ['Tage im Homeoffice', String(Math.min(d.ho, r.p.hoDays)), z ? 'Zeile 58 oder 59' : ''] : null]); }
  const tr = k => r.trips.reduce((a, t) => a + t[k], 0);
  put('Werbungskosten (Anlage N)', '', [...['verband', 'arbeitsmittel', 'fortbildung', 'telefon', 'bewerbung', 'umzug', 'steuerhilfe', 'wkrest'].map(k => m(TAX[k].name, s[k], lineOf(k, y))), m('Kontoführung', r.konto + (s.konto || 0), lineOf('konto', y))]);
  put('Reisekosten (Anlage N)', 'Fahrten zur Hochschule oder Berufsschule gehören auch hierher.', [m('Fahrtkosten', tr('drive'), lineOf('reise', y)), m('Verpflegungspauschalen', tr('meal'), z ? 'Zeile 72 bis 77' : ''), m('Übernachtung, Tickets, Nebenkosten', tr('other') + (s.reise || 0), lineOf('reise', y)), m('Vom Arbeitgeber erstattet', tr('back'))]);
  put('Doppelte Haushaltsführung', '', [m('Kosten der Zweitwohnung', s.zweit)]);
  if (l) put('Vorsorgeaufwand', r.pay.final ? 'Auch diese Werte kommen über den Belegabruf.' : 'Vorläufig hochgerechnet.', [m('Rentenversicherung, dein Anteil', r.pay.rv, 'Bescheinigung Zeile 23a'), m('Krankenversicherung', r.pay.kv, 'Bescheinigung Zeile 25'), m('Pflegeversicherung', r.pay.pv, 'Bescheinigung Zeile 26'), m('Arbeitslosenversicherung', r.pay.av, 'Bescheinigung Zeile 27'), m('Haftpflicht, Unfall, Berufsunfähigkeit', s.vorsorge), m('Basisrente', s.basisrente)]);
  put('Riester (Anlage AV)', '', [m('Eigene Beiträge', s.riester)]);
  put('Sonderausgaben', '', [m('Gezahlte Kirchensteuer', r.pay?.kist), m('Spenden', s.spende), m('Partei', s.partei)]);
  put('Außergewöhnliche Belastungen', '', [m('Krankheitskosten', s.krankheit)]);
  put('Haushaltsnahe Aufwendungen', 'Nur Arbeitskosten, unbar bezahlt.', [m('Hilfe im Haushalt', s.haushalt), m('Handwerkerleistungen', s.handwerk)]);
  if (c) put('Kapitalerträge (Anlage KAP)', c.auto ? 'Aus deinen Umsätzen gerechnet. Nimm die Werte der Steuerbescheinigung, sobald du sie hast, dort stehen auch die Zeilen.' : 'Die Zeilen stehen auf der Steuerbescheinigung der Bank.', [m('Kapitalerträge', c.gain), m('Einbehaltene Steuer', c.tax), r.capOwn ? ['Günstigerprüfung beantragen', 'Ja'] : null]);
  put('Übungsleiter und Ehrenamt (Anlage N)', `Steuerfrei bis ${eur0(r.p.uebung)} als Übungsleiter, bis ${eur0(r.p.ehren)} im Ehrenamt.`, [m('Einnahmen', s.uebung)]);
  return { r, out };
}
function elsterSheet() {
  const y = taxY(), { out } = elster(y);
  sheet(`ELSTER ${y}`, `<p class="sub">Tippe auf einen Wert, um ihn zu kopieren.${y > 2025 ? '' : ' Die Zeilen gelten für die Formulare 2025.'}</p>${out.map(g => `<section class="els"><h2>${g.t}</h2>${g.note ? `<p class="sub">${g.note}</p>` : ''}<ul class="list">${g.rows.map(([n, v, l, money]) => `<li><button class="row" data-a="copy" data-v="${esc(v)}"><span class="m"><b>${n}</b>${l ? `<small>${l}</small>` : ''}</span><span class="a">${HIDE && money ? '•••' : esc(v)}</span></button></li>`).join('')}</ul></section>`).join('')}`);
}
async function taxZip() {
  if (PREVIEW) return toast(PREVNOTE);
  const y = taxY(), { r, out } = real(() => elster(y)), items = Object.entries(r.items).flatMap(([k, l]) => l.map(i => ({ k, ...i }))).sort((a, b) => a.k === b.k ? (a.t.date < b.t.date ? -1 : 1) : a.k < b.k ? -1 : 1), files = [], used = {};
  const ext = t => t === 'application/pdf' ? 'pdf' : t === 'image/png' ? 'png' : 'jpg', safe = s => s.normalize('NFC').replace(/[^\wäöüÄÖÜß -]/g, '').trim().slice(0, 40) || 'Beleg', dd = d => d.split('-').reverse().join('.'); let n = 0, miss = 0;
  const add = async (ref, name) => { let d; try { d = await docs.get(ref.id); } catch {} if (!d) { miss++; return ''; } const f = `Belege/${String(++n).padStart(3, '0')} ${safe(name)}.${ext(d.type)}`; files.push([f, d.buf]); return f; };
  for (const i of items) { used[i.t.id] ||= (await Promise.all((i.t.docs || []).map(d => add(d, `${i.t.date} ${i.t.note}`)))).filter(Boolean); i.files = used[i.t.id]; }
  const own = []; for (const d of S.tax.years[y]?.docs || []) own.push([d.name, await add(d, d.name)]);
  const tab = (h, rows) => `<table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`, link = f => `<a href="${encodeURI(f)}">${esc(f.slice(7))}</a>`;
  const html = real(() => `<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Steuermappe ${y}</title><style>body{font:16px/1.45 system-ui,sans-serif;color:#15202c;max-width:820px;margin:32px auto;padding:0 18px}h1{color:#15283f}h2{margin:34px 0 6px;font-size:20px}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:7px 10px 7px 0;border-bottom:1px solid #dfe5eb;vertical-align:top}td:nth-child(2),th:nth-child(2){font-variant-numeric:tabular-nums}p{color:#586575}</style><h1>Steuermappe ${y}</h1><p>Erstellt am ${dLong(today())} mit Monatsblick. Beträge in Euro. ${r.pay ? `Geschätzte ${r.refund >= 0 ? 'Erstattung' : 'Nachzahlung'}: ${eur0(Math.abs(r.refund))}.` : ''} Schätzung, keine Steuerberatung.</p>${out.map(g => `<h2>${g.t}</h2>${g.note ? `<p>${g.note}</p>` : ''}${g.rows.length ? tab(['Feld', 'Wert', 'Fundstelle'], g.rows.map(x => [x[0], esc(x[1]), x[2] || ''])) : ''}`).join('')}${r.trips.length ? `<h2>Auswärts im Einzelnen</h2>${tab(['Wofür', 'Ab', 'Tage', 'km einfach', 'Fahrt', 'Verpflegung', 'Kosten', 'Erstattet'], r.trips.map(x => [esc(x.t.name), dd(x.t.date), x.t.n, String(x.t.km).replace('.', ','), plain(x.drive), plain(x.meal), plain(x.other), plain(x.back)]))}` : ''}${items.length ? `<h2>Buchungen im Einzelnen</h2>${tab(['Datum', 'Zählt mit', 'Wofür', 'Bereich', 'Bezahlt', 'Beleg'], items.map(i => [dd(i.t.date), plain(i.v), esc(i.t.note), TAX[i.k].name, plain(i.t.amount), i.files.map(link).join('<br>')]))}` : ''}${own.length ? `<h2>Unterlagen</h2>${tab(['Name', 'Datei'], own.map(([a, f]) => [esc(a), f ? link(f) : 'fehlt']))}` : ''}</html>`);
  const q = s => '"' + String(s).replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""') + '"';
  files.unshift([`Steuermappe ${y}.html`, html], ['Buchungen.csv', '\ufeffDatum;Bereich;Text;Bezahlt;Zählt mit;Beleg\r\n' + items.map(i => [dd(i.t.date), q(TAX[i.k].name), q(i.t.note), plain(i.t.amount), plain(i.v), q(i.files.join(', '))].join(';')).join('\r\n')]);
  if (await give(`steuermappe-${y}.zip`, zip(files), 'application/zip')) toast(miss ? `Steuermappe erstellt, ${miss} ${miss === 1 ? 'Beleg fehlt' : 'Belege fehlen'} auf diesem Gerät` : 'Steuermappe erstellt');
}

/* ---- Steuerfelder und Beleg im Blatt „Eintragen“ ---- */
function taxFields() {
  const e = F.obj, saved = F.mode === 'tx' || F.mode === 'extra', t = saved && e ? e.tax : null, rule = F.mode === 'rec' && e && Object.hasOwn(S.tax.rules, norm(e.name)) ? S.tax.rules[norm(e.name)] : null, sel = t ? t.k || 'nein' : rule !== null ? rule || 'nein' : 'auto';
  F.docs = [...(saved && e?.docs || [])];
  return `<details id="taxD" ${F.tax ? 'open' : ''}><summary><span id="taxSum">Steuer und Beleg</span></summary>
  <label><span>Für die Steuer</span><select name="taxk" data-sel="${sel}"></select></label><p class="sub" id="taxHint"></p>
  <div id="taxX"><div class="two" id="taxShare">${numIn('share', 'Beruflicher Anteil in %', t?.share ?? '', '100')}<label id="taxYears"><span>Verteilen auf</span><select name="years">${[[1, 'gar nicht, Computer'], [3, '3 Jahre'], [5, '5 Jahre'], [7, '7 Jahre'], [8, '8 Jahre'], [10, '10 Jahre'], [13, '13 Jahre, Möbel']].map(([v, n]) => `<option value="${v}" ${v === (t?.years || 1) ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><div id="taxLabor">${moneyIn('labor', 'Davon Arbeitskosten in €', t?.labor)}</div></div>
  ${F.mode === 'extra' ? '' : `<label class="chk" id="backL"><input type="checkbox" name="back" ${e && e.amount < 0 && (saved ? isBack(S, e) : S.backs[norm(e.name)]) ? 'checked' : ''}><span class="t">Bekomme ich vom Arbeitgeber erstattet</span></label>`}
  ${F.mode === 'rec' ? '' : '<div id="docs"></div><button type="button" class="btn sec" data-a="doc-add">Beleg fotografieren oder wählen</button>'}</details>`;
}
/* Zeigt nur die Felder, die zur gewählten Art passen. */
function taxSync() {
  bonusSync(); const f = $('#entry'), s = f?.taxk; if (!s) return;
  const inc = F.inc, cur = s.value || s.dataset.sel, note = noteNow(), amount = parseAmount(f.amount.value) || 0, probe = { date: f.date.value || today(), note, amount: inc ? 1 : -1 }, hit = taxOf(S, probe), g = hit || guessTax(note, inc ? 1 : -1);
  const extra = F.mode === 'extra', autoT = extra ? (g ? `${TAX[g.k].name}, erkannt` : 'bitte wählen') : hit ? `${TAX[hit.k].name}, automatisch` : g && !Object.hasOwn(S.tax.rules, norm(note)) ? 'App fragt später nach' : 'nicht relevant';
  s.innerHTML = `<option value="auto">${autoT}</option>${extra ? '' : '<option value="nein">Nicht absetzbar</option>'}${Object.entries(TAX).filter(([, t]) => extra || !!t.inc === !!inc).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}`;
  s.value = cur; if (s.selectedIndex < 0) s.value = 'auto'; delete s.dataset.sel;
  const k = s.value === 'auto' ? (extra ? g?.k : hit?.k) : s.value === 'nein' ? null : s.value, own = (extra || s.value !== 'auto') && k && F.mode !== 'rec';
  if (f.back) { $('#backL').hidden = inc; if (F.mode === 'new' && !F.touched.back) f.back.checked = S.backs[norm(note)] ?? false; }
  const back = !inc && !!f.back?.checked;
  $('#taxSum').textContent = back ? 'Wird erstattet' : k ? `Steuer: ${TAX[k].name}` : F.docs?.length ? (F.docs.length === 1 ? '1 Beleg gespeichert' : `${F.docs.length} Belege gespeichert`) : inc || extra ? 'Steuer und Beleg' : 'Steuer, Beleg, Erstattung';
  $('#taxHint').textContent = back && k ? (k === 'oepnv' ? 'Die Erstattung zieht die App beim Arbeitsweg ab, sobald sie da ist.' : 'Zählt nicht für die Steuer, weil du das Geld zurückbekommst.') : k ? TAX[k].hint + (k === 'arbeitsmittel' && amount > FLAT.gwg ? ' Über 952 € wird der Preis auf mehrere Jahre verteilt, außer bei Computern und Zubehör.' : '') : g && s.value === 'auto' && !extra ? `Könnte ${TAX[g.k].name} sein.` : '';
  $('#taxShare').hidden = !own || !['wk', 'other'].includes(TAX[k].grp); $('#taxYears').hidden = k !== 'arbeitsmittel' || amount <= FLAT.gwg; $('#taxLabor').hidden = !own || !['handwerk', 'haushalt'].includes(k);
}
function readTax(f) {
  const auto = f.taxk?.value === 'auto', seen = F.mode === 'extra' && auto ? guessTax(f.note.value, -1) || guessTax(f.note.value, 1) : null;
  if (!f.taxk || (auto && !seen)) return F.mode === 'extra' ? { err: 'Wähle, wofür der Betrag zählt.' } : { tax: null };
  const k = seen ? seen.k : f.taxk.value === 'nein' ? '' : f.taxk.value, x = { k };
  if (!$('#taxShare').hidden && f.share.value.trim()) { const v = readNum(f.share.value); if (!(v >= 0 && v <= 100)) return { err: 'Der berufliche Anteil liegt zwischen 0 und 100 Prozent.' }; x.share = Math.round(v); }
  if (!$('#taxYears').hidden && !$('#taxShare').hidden) x.years = +f.years.value;
  if (!$('#taxLabor').hidden && f.labor.value.trim()) { const v = readAmt(f.labor.value); if (Number.isNaN(v)) return { err: 'Prüfe die Arbeitskosten.' }; x.labor = v; }
  return { tax: x };
}
async function drawDocs() {
  const box = $('#docs'); if (!box) return;
  const l = await Promise.all((F.docs || []).map(async d => { let b; try { b = await docs.get(d.id); } catch {} return `<li><button type="button" class="thumb" data-a="doc-view" data-v="${d.id}" aria-label="Beleg ansehen">${b && b.type !== 'application/pdf' ? `<img src="${URL.createObjectURL(new Blob([b.buf], { type: b.type }))}" alt="">` : ic(b ? 'tax' : 'x')}</button><button type="button" class="link" data-a="doc-del" data-v="${d.id}">Entfernen</button></li>`; }));
  if ($('#docs') === box) box.innerHTML = l.length ? `<ul class="thumbs">${l.join('')}</ul>` : '';
}
/* Ein Auswahlfeld für alle Belege. DOCCB nimmt die gespeicherten Kennungen entgegen. */
let DOCCB = null;
const pickDocs = cb => { DOCCB = cb; hold(); $('#pick').click(); };
async function docsPicked(files) {
  const out = []; let bad = 0;
  for (const f of files) { try { const d = await shrink(f), id = uid(); await docs.put(id, d); out.push({ id, name: f.name.slice(0, 80) }); } catch { bad++; } }
  if (bad) toast(PREVIEW ? PREVNOTE : 'Diese Datei konnte die App nicht speichern. Nimm ein Foto oder ein PDF.');
  if (out.length) { navigator.storage?.persist?.(); DOCCB?.(out); }
}
async function viewDoc(id) {
  let d; try { d = await docs.get(id); } catch {}
  if (!d) return toast('Dieser Beleg liegt nicht auf diesem Gerät.');
  if (d.type === 'application/pdf') return give('beleg.pdf', d.buf, d.type);
  const v = $('#view'); $('img', v).src = URL.createObjectURL(new Blob([d.buf], { type: d.type })); v.showModal();
}
/* Belege entfernen, die weder in einer Buchung noch in einem Zwischenstand vorkommen, zum Beispiel nach Abbrechen. Nur wenn die Daten sicher geladen sind. */
async function sweepDocs() {
  if (!S.settings.onboarded || !S.tx.length || localStorage.getItem(KEY + '.defekt')) return;
  try { const live = new Set([...docRefs(S).map(d => d.id), ...(await snaps.all()).flatMap(x => x.refs)]), old = (await docs.keys()).filter(k => !live.has(k)); if (old.length) await docs.del(old); } catch {}
}
const A_TAX = {
  'tax-year': v => { UI.ty = UI.ky = Math.max(firstTaxYear, Math.min(+today().slice(0, 4), taxY() + +v)); render(); }, 'tax-open': v => { UI.ty = UI.ky = +v; render(); scrollTo(0, 0); },
  'tax-ask': askSheet, 'tax-q': (v, b) => { const q = Y(taxY()).q ||= {}; q[v] = +b.dataset.k; S.settings.changes++; save(); askSheet(); render(); },
  'tax-do': k => { const a = FRAGEN.find(f => f[0] === k)[3]; if (a) return A[a](); A['tax-add'](); const f = $('#entry'); f.taxk.value = k; taxSync(); f.amount.focus(); }, 'kap-y': v => { UI.ky = +v; A.tab('kap'); },
  'tax-yes': (v, b) => change(b.dataset.k ? `Zählt jetzt als ${TAX[b.dataset.k].name}` : 'Gemerkt', () => { S.tax.rules[v] = b.dataset.k; }),
  'tax-pay': () => paySheet(), 'tax-paymode': v => paySheet(!!v), 'tax-payclear': () => { close(); change('Lohn entfernt', () => { delete Y(taxY()).pay; }); },
  'tax-way': waySheet, 'tax-trips': () => taxYear(S, taxY()).trips.length ? tripsSheet() : tripSheet(), 'tax-trip': v => tripSheet(v || null),
  'tax-multi': v => { const { t } = readTrip($('#tripF')); tripSheet(F.trip, { ...t, km: t.km || '', multi: !!v }); },
  'tax-tripdel': () => { const id = F.trip; close(); change('Gelöscht', () => { S.tax.trips = S.tax.trips.filter(t => t.id !== id); }); },
  'tax-cap': capSheet, 'tax-cat': taxCatSheet, 'tax-calc': calcSheet, 'tax-elster': elsterSheet, 'tax-zip': taxZip, 'tax-add': () => { const y = taxY(); entry({ mode: 'extra', tax: true, date: y === +today().slice(0, 4) ? today() : `${y}-12-31` }); $('#entry').note.focus(); },
  'edit-extra': v => { const t = S.tax.extra.find(t => t.id === v); entry({ mode: 'extra', tax: true, obj: { ...t }, note: t.note, amount: t.amount, date: t.date }); }, 'tax-open-go': v => { UI.ty = UI.ky = +v; A.tab('tax'); }, 'tax-go': () => { UI.ty = null; A.tab('tax'); },
  copy: async v => { try { await navigator.clipboard.writeText(v); toast(HIDE ? 'Kopiert' : `${v} kopiert`); } catch { toast('Kopieren geht hier nicht.'); } },
  'doc-add': () => pickDocs(l => { if (!F) return; F.docs.push(...l); drawDocs(); taxSync(); }), 'doc-view': viewDoc, 'doc-del': v => { F.docs = F.docs.filter(d => d.id !== v); drawDocs(); taxSync(); },
  'doc-year': v => { const y = taxY(), have = (S.tax.years[y]?.docs || []).filter(d => d.name === v); if (v && have.length) return docYearSheet(v); pickDocs(l => change('Unterlage gespeichert', () => { const o = Y(y); (o.docs ||= []).push(...l.map(d => ({ id: d.id, name: v || d.name }))); })); },
  'doc-more': v => pickDocs(l => { close(); change('Unterlage gespeichert', () => { Y(taxY()).docs.push(...l.map(d => ({ id: d.id, name: v }))); }); }),
  'doc-yeardel': v => { close(); change('Unterlage entfernt', () => { const o = Y(taxY()); o.docs = o.docs.filter(d => d.id !== v); }); },
  'view-close': () => $('#view').close()
};
function docYearSheet(name) { const l = S.tax.years[taxY()].docs.filter(d => d.name === name); sheet(esc(name), `<ul class="list">${l.map((d, i) => `<li class="pair"><button class="row" data-a="doc-view" data-v="${d.id}">${tile('tax')}<span class="m"><b>Seite ${i + 1}</b><small>ansehen</small></span></button><button class="link" data-a="doc-yeardel" data-v="${d.id}">Entfernen</button></li>`).join('')}</ul><button class="btn sec" data-a="doc-more" data-v="${esc(name)}">Weitere Seite hinzufügen</button>`); }
const SUB_TAX = {
  payF: f => {
    const o = { month: F.payMonth }, y = taxY();
    for (const k of ['gross', 'lst', 'kist', 'rv', 'kv', 'pv', 'av', 'soli', 'extra', 'way', 'subst']) if (f[k]) { const v = readAmt(f[k].value); if (Number.isNaN(v)) return showErr(f, 'Prüfe die Beträge, zum Beispiel 3.750 oder 454,20.'); o[k] = v; }
    if (o.month) { o.n = readNum(f.n.value) ?? 12; if (!(o.n > 0 && o.n <= 14)) return showErr(f, 'Gib an, wie viele Monate du so verdienst.'); o.n = Math.round(o.n); }
    if (!o.gross) return showErr(f, 'Gib dein Brutto ein.');
    if (o.month && o.gross > 1500000 && !F.sure) { F.sure = 1; return showErr(f, 'Ist das dein Brutto für einen einzigen Monat? Dann tippe noch einmal auf Speichern. Sonst wähle oben „Ganzes Jahr“.'); }
    if ((o.lst || 0) >= o.gross) return showErr(f, 'Die Lohnsteuer kann nicht höher sein als das Brutto.');
    close(); change('Lohn gespeichert', () => { Y(y).pay = o; });
  },
  wayF: f => { const { w, o, err, only } = readWay(f), y = taxY(); if (err) return showErr(f, err); close(); change('Arbeitsweg gespeichert', () => { const j = Y(y); Object.assign(j, o); for (const k of ['from', 'until']) if (!j[k]) delete j[k]; if (only) j.way = w; else { delete j.way; S.tax.way = w; } }); },
  tripF: f => { const { t, err } = readTrip(f), id = F.trip; if (err || !t.name) return showErr(f, err || 'Gib an, wohin oder wofür.'); close(); change('Gespeichert', () => { const x = S.tax.trips.find(x => x.id === id); if (x) Object.assign(x, t); else S.tax.trips.push({ id: uid(), ...t }); }); },
  capF: f => { const gain = readAmt(f.gain.value), tax = readAmt(f.tax.value), y = taxY(), abroad = f.abroad.checked; if (Number.isNaN(gain) || Number.isNaN(tax)) return showErr(f, 'Prüfe die Beträge.'); close(); change('Gespeichert', () => { if (gain === null && tax === null) delete Y(y).cap; else Y(y).cap = { gain: gain || 0, tax: tax || 0, abroad }; }); }
};
function taxHints() {
  const T = today(), y = taxNow(), ask = taxAsk(S, y), out = [], id = `steuer:${T.slice(0, 7)}`, r = taxParams(y), rec = S.tax.years[y] || {}, h = (id, k, t, b, a) => ({ id, k, t, b, a });
  if (ask.length && !S.dismissed[id]) out.push(h(id, 'tax', `<b>${ask.length === 1 ? 'Eine Ausgabe' : `${ask.length} Ausgaben`}</b> könnte${ask.length === 1 ? '' : 'n'} deine Steuer senken.`, 'Kurz klären', 'tax-go'));
  if (y < +T.slice(0, 4) && T.slice(5) >= '03-01' && !rec.done && (rec.pay || S.tax.way) && !S.dismissed['erkl:' + y]) out.push(h('erkl:' + y, 'tax', `Deine Steuererklärung <b>${y}</b> ist noch offen${r.pflicht && T <= r.pflicht ? `. Mit Abgabepflicht gilt der ${dLong(r.pflicht)}` : ''}.`, 'Steuer öffnen', 'tax-go'));
  /* Letzte Frist für ein älteres Jahr. */
  for (const x of taxEnding(S, T)) if (!S.dismissed['frist:' + x.y]) out.unshift({ ...h('frist:' + x.y, 'tax', x.refund === null ? `Hast du <b>${x.y}</b> gearbeitet und keine Steuererklärung abgegeben? Freiwillig geht das nur noch bis <b>${dLong(x.frei)}</b>.` : `Die Steuererklärung <b>${x.y}</b> kannst du nur noch bis <b>${dLong(x.frei)}</b> abgeben. Geschätzt bekommst du <b>${eur0(x.refund)}</b> zurück.`, 'Ansehen', 'tax-open-go'), v: x.y });
  /* Vor dem Jahreswechsel: Der Rest vom Pauschbetrag verfällt. */
  const j = +T.slice(0, 4), kid = 'frei:' + j; if (T.slice(5) >= '11-15' && !S.dismissed[kid] && !S.tax.years[j]?.cap && S.trades.length) { const rest = capSum(S, j).rest, l = rest > 5000 && depots().some(a => a.kind === 'depot' && hasUnits(S, a) && (fillRest(S, a, T, rest)?.gain || 0) > 5000); if (l) out.push(h(kid, 'trend', `Von deinem Pauschbetrag für Zinsen und Depot sind noch <b>${eur0(rest)}</b> frei. Am 31. Dezember verfällt der Rest.`, 'Ansehen', 'kap-go')); }
  return out;
}
