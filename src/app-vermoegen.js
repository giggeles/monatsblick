/* Oberfläche Vermögen. Die Werte berechnet vermoegen.js. */
const LOOK = { giro: 'gehalt', tag: 'sparen', depot: 'trend', krypto: 'cube', rente: 'vers', bar: 'gehalt', immo: 'wohnen', sach: 'mobil', leih: 'lent', ziel: 'flag', schuld: 'gehalt' };
/* So stehen die Posten im Bestand beisammen. */
const GROUP = [['Konten und Bargeld', ['giro', 'tag', 'bar']], ['Depot und Krypto', ['depot', 'krypto']], ['Altersvorsorge', ['rente']], ['Sparziele', ['ziel']], ['Immobilien und Sachwerte', ['immo', 'sach', 'leih']], ['Schulden', ['schuld']]];
const plus = v => `${v > 0 && !HIDE ? '+' : ''}${eur0(v)}`;
function rowAsset(x, T) {
  const a = x.a, last = a && a.vals.reduce((m, v) => v.d > m ? v.d : m, ''), units = a && hasUnits(S, a), g = a && assetGain(S, a, T), up = a && ACCT.includes(a.kind);
  const say = x.auto ? x.kind === 'ziel' ? 'zählt von selbst mit' : 'rechnet mit deinen Buchungen' : units ? `${stk(+unitValue(S, a, T).n.toFixed(4))} Stück, Kurs vom ${dShort(priceAt(S, a, T).d || last)}` : up ? `abgeglichen am ${dShort(last)}` : `${a.feed ? x.kind === 'schuld' ? 'sinkt automatisch, ' : 'wächst automatisch, ' : ''}Stand ${dShort(last)}`;
  return `<li><button class="row" data-a="${x.id === 'konto' ? 'balance' : x.kind === 'ziel' ? 'goal' : 'asset'}" data-v="${x.id === 'konto' ? '' : x.id}">${tile(LOOK[x.kind])}<span class="m"><b>${esc(x.name)}</b><small>${say}</small></span><span class="a">${eur0(x.v)}${g ? `<small class="${g > 0 ? 'pos' : 'neg'}">${plus(g)}</small>` : ''}</span></button></li>`;
}
function vWealth() {
  const T = today(), l = wealthAt(S, T), sum = total(l), mon = addDays(`${T.slice(0, 7)}-01`, -1), yr = `${+T.slice(0, 4) - 1}-12-31`, cm = wealthChange(S, mon, T), cy = wealthAt(S, yr).some(x => x.kind !== 'ziel') ? wealthChange(S, yr, T) : null, hist = wealthHistory(S, T, 24), stale = staleAssets(S, T), have = total(l.filter(x => x.v > 0));
  const loose = S.rec.filter(r => r.cat === 'sparen' && !r.goal && !r.until && !S.assets.some(a => a.feed === r.id)), say = v => `<b>${eur0(Math.abs(v))} ${v < 0 ? 'weniger' : 'mehr'}</b>`;
  return `${panel(`${pageHead('Vermögen')}${tabs()}${hero('Alles zusammen', eur0(sum), `<p class="sub" id="wTxt">${!l.length ? 'Trag ein, was du hast und was du schuldest.' : cy !== null && cy !== cm ? `Seit Jahresanfang ${say(cy)}${cm !== null ? `, diesen Monat ${plus(cm)}` : ''}.` : cm !== null ? `Diesen Monat ${say(cm)}.` : 'Ab dem nächsten Monat siehst du hier, was sich ändert.'}</p>${hist.length > 1 ? `<svg class="hc" id="wline" role="img" aria-label="Verlauf des Vermögens von ${eur0(hist[0].v)} auf ${eur0(sum)}"></svg>` : ''}`, sum < 0)}`)}
  ${stale.length && l.length ? `<button class="act" data-a="asset-all">${ic('rec')}<span><b>Werte aktualisieren</b><small>${stale.length === 1 ? `${esc(stale[0].name)} ist` : `${stale.length} Posten sind`} älter als einen Monat</small></span></button>` : ''}
  ${loose.length ? `<section class="todo">${loose.map(r => `<div class="hint"><div class="m">${tile('trend')}<p><b>${esc(r.name)}</b> geht jeden Monat vom Konto ab. Wohin fließt das Geld?</p></div><div class="acts"><button class="do" data-a="asset-for" data-v="${r.id}">Depot oder Konto zuordnen</button></div></div>`).join('')}</section>` : ''}
  ${GROUP.map(([t, ks]) => { const g = l.filter(x => ks.includes(x.kind)).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), v = total(g); return g.length ? sec(t, `<ul class="list">${g.map(x => rowAsset(x, T)).join('')}</ul>`, `<span class="sub">${eur0(v)}${v > 0 && have > v ? `, ${pct(v, have)}` : ''}</span>`) : ''; }).join('')}
  ${S.assets.length && !stale.length ? '<button class="btn sec" data-a="asset-all">Kurse und Werte aktualisieren</button>' : ''}${accountsOf(S).length ? '<button class="btn sec" data-a="move">Zwischen Konten umbuchen</button>' : ''}
  ${sec('Hinzufügen', `<div class="chips wrap">${S.settings.balance ? '' : '<button data-a="balance">Girokonto</button>'}${OWNKINDS.filter(k => k !== 'giro' || S.settings.balance).map(k => `<button data-a="asset-new" data-v="${k}">${k === 'giro' ? 'Weiteres Konto' : KIND[k]}</button>`).join('')}</div><p class="sub">Girokonto und Sparziele zählt die App von selbst mit. Depot, Krypto und andere Werte trägst du etwa einmal im Monat nach.</p>`)}`;
}
function drawWealth() {
  const svg = $('#wline'), txt = $('#wTxt').innerHTML, h = wealthHistory(S, today(), 24), w = svg.clientWidth, H = svg.clientHeight, vs = h.map(p => p.v), hi = Math.max(...vs), lo = Math.min(...vs, hi * .6), sp = hi - lo || 1, n = daysBetween(h[0].d, h.at(-1).d) || 1, x = d => daysBetween(h[0].d, d) / n * (w - 24), y = v => 14 + (hi - v) / sp * (H - 52), pts = h.map(p => `${x(p.d).toFixed(1)} ${y(p.v).toFixed(1)}`), end = h.at(-1);
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  svg.innerHTML = `<path class="a" d="M0 ${H}L${pts.join('L')}L${w} ${y(end.v).toFixed(1)}V${H}Z"/><path class="l" d="M${pts.join('L')}"/><circle class="p" cx="${x(end.d)}" cy="${y(end.v)}" r="5"/>`;
  svg.onpointermove = svg.onpointerdown = e => { const px = e.clientX - svg.getBoundingClientRect().left, p = h.reduce((m, q) => Math.abs(x(q.d) - px) < Math.abs(x(m.d) - px) ? q : m), c = $('.p', svg); c.setAttribute('cx', x(p.d)); c.setAttribute('cy', y(p.v)); $('#wTxt').innerHTML = p === end ? txt : `Am ${dLong(p.d)} waren es <b>${eur0(p.v)}</b>.`; };
  svg.onpointerleave = () => { const c = $('.p', svg); c.setAttribute('cx', x(end.d)); c.setAttribute('cy', y(end.v)); $('#wTxt').innerHTML = txt; };
}
const qtyKinds = ['depot', 'krypto'], qtyText = q => String(q).replace('.', ',');
const BANKED = ['giro', 'tag', 'depot', 'krypto'];
function assetSheet(id, kind, feed) {
  const a = S.assets.find(a => a.id === id), k = a?.kind || kind, T = today(), units = !!a && hasUnits(S, a), u = units && unitValue(S, a, T), v = a && valNow(a), acct = ACCT.includes(k), debt = k === 'schuld', recs = S.rec.filter(r => !r.until && (debt ? r.amount < 0 && r.cat !== 'sparen' : r.cat === 'sparen' && !r.goal)), q = qtyKinds.includes(k), fd = a?.feed || feed, g = units && gainOf(S, a, T), own = units ? tradesOf(S, a.id).reverse() : [];
  F = { asset: id, kind: k, units };
  const date = `<label><span>Stand vom</span><input type="date" name="date" value="${T}" max="${T}"></label>`;
  sheet(a ? esc(a.name) : `${KIND[k]} hinzufügen`, `${units ? `<p class="big">${eur0(u.v + u.wait)}</p><p class="sub">${stk(+u.n.toFixed(6))} Stück zu ${eur(u.p)}${u.wait ? `, dazu ${eur0(u.wait)} Sparraten` : ''}</p><ul class="sum">${sumRow('Eingezahlt, noch im Depot', eur(g.cost))}${sumRow('Kursgewinn', eur(g.open), { cls: g.open < 0 ? 'neg' : 'pos' })}${g.real ? sumRow('Aus Verkäufen', eur(g.real), { cls: g.real < 0 ? 'neg' : 'pos' }) : ''}${g.inc ? sumRow('Dividenden und Zinsen', eur(g.inc), { cls: 'pos' }) : ''}</ul>` : ''}<form id="assetF" class="f"><label><span>Name</span><input name="what" maxlength="60" autocomplete="off" value="${esc(a?.name || (feed ? S.rec.find(r => r.id === feed).name : ''))}" placeholder="${{ depot: 'z. B. Welt-ETF', tag: 'z. B. Tagesgeld ING', schuld: 'z. B. Studienkredit', sach: 'z. B. Auto', krypto: 'z. B. Bitcoin', immo: 'z. B. Wohnung', giro: 'z. B. Gemeinschaftskonto' }[k] || KIND[k]}"></label>
  ${units ? `<div class="two">${moneyIn('price', 'Kurs heute in €', null, shy(Math.round(u.p)))}${date}</div>` : `${q ? `<div class="two">${numIn('qty', 'Stück, freiwillig', a?.qty ? qtyText(a.qty) : '', 'z. B. 42,5')}${moneyIn('price', 'Kurs je Stück in €', null, a?.qty && v ? shy(Math.round(v / a.qty)) : '')}</div>` : ''}
  <div class="two">${acct ? `<label><span>Stand heute in €</span><input class="amt" name="value" inputmode="text" autocomplete="off" placeholder="0,00" value="${a ? (v < 0 ? '-' : '') + plain(v) : ''}"></label>` : moneyIn('value', debt ? 'Restschuld heute in €' : 'Wert heute in €', v)}${date}</div>
  ${debt ? numIn('rate', 'Zinsen im Jahr in %', a?.rate ? qtyText(a.rate) : '', '0') : ''}${q ? moneyIn('paid', 'Bisher eingezahlt, für den Gewinn', a?.paid ? a.paid.v - feedTx(S, a, a.paid.d, T).reduce((s, t) => s + t.amount, 0) : null, 'freiwillig') : ''}`}
  ${a && acct ? `<label class="chk gap"><input type="checkbox" name="fix" ${k === 'bar' ? 'checked' : ''}><span class="t">Unterschied zum bisherigen Stand als „Nicht zugeordnet“ eintragen</span></label>` : acct ? `<p class="sub gap">Beim Eintragen wählst du dann, von welchem Konto bezahlt wurde.${k === 'bar' ? ' Kurz geht es auch so: „8 Bäcker bar“.' : ''}</p>` : ''}${recs.length ? `<label><span>${debt ? 'Wird abbezahlt mit' : 'Bekommt automatisch Geld von'}</span><select name="feed"><option value="">nichts</option>${recs.map(r => `<option value="${r.id}" ${r.id === fd ? 'selected' : ''}>${esc(r.name)}, ${eur0(Math.abs(r.amount))} ${FREQ[r.freq]}</option>`).join('')}</select></label>` : ''}
  ${k === 'depot' ? `<label><span>Art, wichtig für die Steuer</span><select name="art">${artOpts(a ? artOf(a) : 'etf')}</select></label>` : ''}${BANKED.includes(k) ? `<div class="two"><label><span>Bank${q ? ' oder Broker' : ''}</span><input name="bank" maxlength="40" autocomplete="off" list="banks" value="${esc(a?.bank)}" placeholder="freiwillig"></label>${k === 'depot' ? `<label><span>ISIN</span><input name="isin" maxlength="12" autocomplete="off" autocapitalize="characters" value="${esc(a?.isin)}" placeholder="freiwillig"></label>` : ''}</div><datalist id="banks">${banksOf().map(b => `<option value="${esc(b)}">`).join('')}</datalist>` : ''}
  ${ERR}<button class="btn">Speichern</button>${q && a ? `<section><div class="hd"><h3>Käufe und Verkäufe</h3><button type="button" class="link" data-a="trade-for" data-v="${id}">Eintragen</button></div>${own.length ? `<ul class="list">${own.slice(0, 40).map(t => rowTrade(t, false)).join('')}</ul>` : '<p class="sub">Trag Käufe und Verkäufe ein, dann rechnet die App Stückzahl, Gewinn und Steuer selbst.</p>'}</section>` : ''}
  ${a ? `<details><summary>${units ? 'Frühere Werte' : 'Frühere Stände'}</summary><ul class="calcl">${[...a.vals].sort((x, y) => x.d < y.d ? 1 : -1).slice(0, 12).map(p => `<li><span>${dLong(p.d)}</span><span>${eur(p.v)}</span>${a.vals.length > 1 ? `<button type="button" class="link" data-a="asset-valdel" data-v="${p.d}" aria-label="Wert vom ${dLong(p.d)} löschen">Löschen</button>` : ''}</li>`).join('')}</ul></details>${units ? '' : `<button type="button" class="btn sec" data-a="asset-gone">${debt ? 'Ist abbezahlt' : 'Verkauft oder aufgelöst'}</button>`}<button type="button" class="btn del" data-a="asset-del">Mit ${units ? 'allen Umsätzen' : 'Verlauf'} löschen</button>` : ''}</form>`);
}
const banksOf = () => [...new Set([...S.assets.map(a => a.bank), ...S.fsa.map(f => f.b)].filter(Boolean))].sort();
/* Bei Posten mit Stückzahl zählt der Kurs, sonst der Wert. */
const perUnit = a => { if (hasUnits(S, a)) { const u = unitValue(S, a, today()); return u.n ? u.p : null; } return a.qty ? valNow(a) / a.qty : null; };
function allSheet() {
  const T = today(), l = S.assets.filter(a => assetValue(S, a, T) !== null);
  sheet('Werte aktualisieren', `<form id="allF" class="f"><p class="sub">Trag nur ein, was sich geändert hat. Bei Posten mit Stückzahl genügt der Kurs.</p>${l.map(a => { const p = perUnit(a), n = hasUnits(S, a) ? unitValue(S, a, T).n : a.qty; return `<label class="two mid"><span class="t">${esc(a.name)}${p !== null ? `<small>${stk(+n.toFixed(4))} Stück, Kurs</small>` : ''}</span><input name="v_${a.id}" inputmode="decimal" autocomplete="off" placeholder="${shy(Math.round(p ?? valNow(a)))}"></label>`; }).join('')}${ERR}<button class="btn">Speichern</button></form>`);
}
/* Konten dürfen im Minus sein, alles andere hat nur einen Betrag. */
const valNow = a => { const v = assetValue(S, a, today()) ?? a.vals[a.vals.length - 1].v; return ACCT.includes(a.kind) ? v : Math.abs(v); };
const setVal = (a, d, v) => { a.vals = [...a.vals.filter(x => x.d !== d), { d, v, ...(ACCT.includes(a.kind) ? { t: Date.now() + 1 } : {}) }].sort((x, y) => x.d < y.d ? -1 : 1); };
/* Wert zu einem Kurs. Mit Umsätzen zählt der Bestand an diesem Tag. */
const valOf = (a, d, p) => Math.round(p * (hasUnits(S, a) ? unitValue(S, a, d).n : a.qty));
const A_WEALTH = {
  asset: v => assetSheet(v), 'trade-for': v => tradeSheet({ t: 'kauf', a: v }), 'asset-new': v => assetSheet(null, v), 'asset-for': v => assetSheet(null, 'depot', v), 'asset-all': allSheet,
  'asset-gone': () => { const id = F.asset; close(); change('Zählt ab heute nicht mehr mit', () => { S.assets.find(a => a.id === id).gone = today(); }); },
  'asset-del': () => { const id = F.asset; close(); change('Gelöscht', () => { S.assets = S.assets.filter(a => a.id !== id); S.trades = S.trades.filter(t => t.a !== id); for (const g of S.goals) if (g.acc === id) delete g.acc; }); },
  'asset-valdel': v => { const id = F.asset; close(); change('Wert gelöscht', () => { const a = S.assets.find(a => a.id === id); a.vals = a.vals.filter(x => x.d !== v); }); }
};
const SUB_WEALTH = {
  assetF: f => {
    const { asset: id, kind, units } = F, name = f.what.value.trim() || KIND[kind], num = (k, r = readAmt) => f[k] ? r(f[k].value) : null, price = num('price'), rate = num('rate', readNum), paid = num('paid'), d = f.date.value, feed = f.feed?.value || null, fix = f.fix?.checked, qty = num('qty', readNum), isin = (f.isin?.value || '').replace(/\s/g, '').toUpperCase(); let v = units ? null : ACCT.includes(kind) && f.value.value.trim() ? parseSigned(f.value.value) ?? NaN : readAmt(f.value.value);
    if ([qty, price, rate, paid, v].some(Number.isNaN)) return showErr(f, 'Prüfe die Zahlen, zum Beispiel 1.250 oder 42,5.');
    if (!units && price && qty) v = Math.round(price * qty);
    if (!units && v === null) return showErr(f, qty ? 'Gib den Kurs oder den Wert ein.' : 'Gib den Wert ein.');
    if (!validIso(d) || d > today()) return showErr(f, 'Wähle ein Datum bis heute.');
    if (rate >= 100) return showErr(f, 'Prüfe den Zinssatz.');
    if (isin && !isinOk(isin)) return showErr(f, 'Die ISIN stimmt nicht. Sie hat zwölf Zeichen, zum Beispiel IE00B4L5Y983.');
    close(); change('Gespeichert', () => {
      let a = S.assets.find(a => a.id === id); if (!a) S.assets.push(a = { id: uid(), kind, vals: [] });
      const old = a.vals.length ? valNow(a) : null, was = a.feed || null; Object.assign(a, { name, feed }); if (f.art) a.art = f.art.value;
      for (const [k, x] of [['bank', f.bank?.value.trim()], ['isin', isin]]) if (x) a[k] = x; else delete a[k];
      if (units) { if (price) setVal(a, d, valOf(a, d, price)); return; }
      Object.assign(a, { qty, rate }); if (paid === null) delete a.paid; else a.paid = { d: today(), v: paid };
      if (fix && old !== null && v !== old && d === today()) S.tx.push({ id: uid(), date: d, amount: v - old, note: 'Nicht zugeordnet', cat: v < old ? 'sonst' : 'einnahme', c: Date.now(), acc: a.id });
      if (old === null || v !== old || d !== today() || was !== feed) setVal(a, d, v);
    });
  },
  allF: f => {
    const up = []; for (const a of S.assets) { const i = f['v_' + a.id]; if (!i) continue; const v = ACCT.includes(a.kind) && i.value.trim() ? parseSigned(i.value) ?? NaN : readAmt(i.value); if (Number.isNaN(v)) return showErr(f, `Prüfe den Betrag bei ${a.name}.`); up.push([a.id, v === null ? null : perUnit(a) !== null ? valOf(a, today(), v) : v]); }
    close(); change('Werte aktualisiert', () => { for (const [id, v] of up) { const a = S.assets.find(a => a.id === id); setVal(a, today(), v ?? (hasUnits(S, a) ? unitValue(S, a, today()).v : valNow(a))); } });
  }
};
