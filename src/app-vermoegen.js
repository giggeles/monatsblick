/* Oberfläche Vermögen. Die Werte berechnet vermoegen.js. */
const LOOK = { giro: ['gehalt', '#4a6122'], tag: ['sparen', '#2b6399'], depot: ['stat', '#c99a2e'], krypto: ['cube', '#c9774b'], rente: ['vers', '#8fa365'], bar: ['einnahme', '#a87e2e'], immo: ['wohnen', '#6d7263'], sach: ['mobil', '#c9774b'], leih: ['rec', '#858b74'], ziel: ['sparen', '#7d9cb8'], schuld: ['gehalt', '#6d7263'] };
const ktile = k => `<span class="tile" style="--c:${LOOK[k][1]}">${ic(LOOK[k][0])}</span>`;
const plus = v => `${v > 0 && !HIDE ? '+' : ''}${eur0(v)}`;
function vWealth() {
  const T = today(), l = wealthAt(S, T), sum = total(l), mon = addDays(`${T.slice(0, 7)}-01`, -1), yr = `${+T.slice(0, 4) - 1}-12-31`, cm = wealthChange(S, mon, T), cy = wealthAt(S, yr).some(x => x.kind !== 'ziel') ? wealthChange(S, yr, T) : null, hist = wealthHistory(S, T, 24), good = l.filter(x => x.v >= 0 && x.kind !== 'schuld').sort((a, b) => b.v - a.v), debt = l.filter(x => !good.includes(x)), stale = staleAssets(S, T);
  const kinds = Object.entries(good.reduce((o, x) => (o[x.kind] = (o[x.kind] || 0) + x.v, o), {})).filter(k => k[1] > 0).sort((a, b) => b[1] - a[1]), pos = kinds.reduce((a, k) => a + k[1], 0), loose = S.rec.filter(r => r.cat === 'sparen' && !r.goal && !r.until && !S.assets.some(a => a.feed === r.id));
  const row = x => { const a = x.a, last = a && a.vals.reduce((m, v) => v.d > m ? v.d : m, ''), g = a && assetGain(S, a, T); return `<li><button class="row" data-a="${x.id === 'konto' ? 'balance' : x.kind === 'ziel' ? 'goal' : 'asset'}" data-v="${x.id === 'konto' ? '' : x.id}">${ktile(x.kind)}<span class="m"><b>${esc(x.name)}</b><small>${x.auto ? 'rechnet sich selbst weiter' : `${ACCT.includes(a.kind) ? `rechnet mit, abgeglichen ${dShort(last)}` : `${a.feed ? 'wächst automatisch, ' : ''}Stand ${dShort(last)}`.replace('wächst', x.kind === 'schuld' ? 'sinkt' : 'wächst')}`}</small></span><span class="a">${eur0(x.v)}${g ? `<small class="${g > 0 ? 'pos' : 'neg'}">${plus(g)}</small>` : ''}</span></button></li>`; };
  return `${panel(`${pageHead('Vermögen')}${hero('Alles zusammen', eur0(sum), `<p class="sub">${cm !== null ? `${plus(cm)} in diesem Monat` : 'Trag ein, was du hast und was du schuldest.'}${cy !== null && cy !== cm ? `<br>${plus(cy)} seit Jahresanfang` : ''}</p>`, hist.length > 1 ? `<svg class="line" id="wline" role="img" aria-label="Verlauf des Vermögens von ${eur0(hist[0].v)} auf ${eur0(sum)}"></svg><p class="sub" id="wTxt">${dLong(hist[0].d)} bis heute</p>` : '')}`)}
  ${stale.length && l.length ? `<button class="btn" data-a="asset-all">Werte aktualisieren</button>` : ''}
  ${loose.map(r => `<section><div class="hint"><div class="m">${ktile('depot')}<p><b>${esc(r.name)}</b> geht jeden Monat vom Konto ab. Wohin fließt das Geld?</p></div><div class="acts"><button class="do" data-a="asset-for" data-v="${r.id}">Depot oder Konto zuordnen</button></div></div></section>`).join('')}
  ${good.length ? `<section><div class="hd"><h2>Was du hast</h2><div class="pair"><span class="sub">${eur0(total(good))}</span><button class="link" data-a="move">Umbuchen</button></div></div><div class="band" aria-hidden="true">${kinds.map(([k, v]) => `<i style="flex:${v} 1 0;background-color:${LOOK[k][1]}"></i>`).join('')}</div><p class="mix">${kinds.map(([k, v]) => `<span><i style="background:${LOOK[k][1]}"></i>${KIND[k]} ${Math.round(v / pos * 100)} %</span>`).join('')}</p><ul class="list">${good.map(row).join('')}</ul></section>` : ''}
  ${debt.length ? `<section><div class="hd"><h2>Was du schuldest</h2><span class="sub">${eur0(Math.abs(total(debt)))}</span></div><ul class="list">${debt.map(row).join('')}</ul></section>` : ''}
  ${runwayBlock()}${futureBlock()}
  <section><div class="hd"><h2>Hinzufügen</h2></div><div class="chips wrap">${S.settings.balance ? '' : '<button data-a="balance">Girokonto</button>'}${OWNKINDS.filter(k => k !== 'giro' || S.settings.balance).map(k => `<button data-a="asset-new" data-v="${k}">${k === 'giro' ? 'Weiteres Konto' : KIND[k]}</button>`).join('')}</div><p class="sub">Dein Girokonto und deine Sparziele zählt die App von selbst mit. Depot, Krypto und andere Werte trägst du etwa einmal im Monat nach.</p></section>`;
}
function drawWealth() {
  const svg = $('#wline'); if (!svg) return;
  const h = wealthHistory(S, today(), 24), w = svg.clientWidth, H = 170, vs = h.map(p => p.v), hi = Math.max(...vs), lo = Math.min(...vs), span = hi - lo || 1, n = daysBetween(h[0].d, h[h.length - 1].d) || 1, x = d => 10 + daysBetween(h[0].d, d) / n * (w - 20), y = v => 26 + (hi - v) / span * (H - 70);
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  svg.innerHTML = `<path d="M0 ${H - 28}H${w}" stroke="#ffffff24"/>${ln('M' + h.map(p => `${x(p.d).toFixed(1)} ${y(p.v).toFixed(1)}`).join('L'))}${dot(x(h[h.length - 1].d), y(vs[vs.length - 1]))}<circle id="wdot" r="5" fill="#fff" stroke="var(--pan2)" stroke-width="2" visibility="hidden"/><text x="4" y="${H - 8}">${df({ month: 'short', year: 'numeric' })(h[0].d)}</text><text x="${w - 4}" y="${H - 8}" text-anchor="end">heute</text>`;
  svg.onpointermove = svg.onpointerdown = e => { const px = e.clientX - svg.getBoundingClientRect().left, p = h.reduce((m, q) => Math.abs(x(q.d) - px) < Math.abs(x(m.d) - px) ? q : m), c = $('#wdot'); c.setAttribute('visibility', 'visible'); c.setAttribute('cx', x(p.d)); c.setAttribute('cy', y(p.v)); $('#wTxt').textContent = `${dLong(p.d)}: ${eur0(p.v)}`; };
}
const qtyKinds = ['depot', 'krypto'], qtyText = q => String(q).replace('.', ',');
function assetSheet(id, kind, feed) {
  const a = S.assets.find(a => a.id === id), k = a?.kind || kind, T = today(), v = a && valNow(a), acct = ACCT.includes(k), debt = k === 'schuld', recs = S.rec.filter(r => !r.until && (debt ? r.amount < 0 && r.cat !== 'sparen' : r.cat === 'sparen' && !r.goal)), q = qtyKinds.includes(k), fd = a?.feed || feed;
  F = { asset: id, kind: k };
  sheet(a ? esc(a.name) : `${KIND[k]} hinzufügen`, `<form id="assetF" class="f"><label><span>Name</span><input name="what" maxlength="60" autocomplete="off" value="${esc(a?.name || (feed ? S.rec.find(r => r.id === feed).name : ''))}" placeholder="${{ depot: 'z. B. Welt-ETF', tag: 'z. B. Tagesgeld ING', schuld: 'z. B. Studienkredit', sach: 'z. B. Auto', krypto: 'z. B. Bitcoin', immo: 'z. B. Wohnung', giro: 'z. B. Gemeinschaftskonto' }[k] || KIND[k]}"></label>
  ${q ? `<div class="two"><label><span>Stück, freiwillig</span><input name="qty" inputmode="decimal" autocomplete="off" value="${a?.qty ? qtyText(a.qty) : ''}" placeholder="z. B. 42,5"></label>${moneyIn('price', 'Kurs je Stück in €', null, a?.qty && v ? plain(Math.round(v / a.qty)) : '')}</div>` : ''}
  <div class="two">${acct ? `<label><span>Stand heute in €</span><input class="amt" name="value" inputmode="text" autocomplete="off" placeholder="0,00" value="${a ? (v < 0 ? '-' : '') + plain(v) : ''}"></label>` : moneyIn('value', debt ? 'Restschuld heute in €' : 'Wert heute in €', v)}<label><span>Stand vom</span><input type="date" name="date" value="${T}" max="${T}"></label></div>
  ${debt ? numIn('rate', 'Zinsen im Jahr in %', a?.rate ? qtyText(a.rate) : '', '0') : ''}
  ${q ? moneyIn('paid', 'Bisher eingezahlt, für den Gewinn', a?.paid ? a.paid.v - feedTx(S, a, a.paid.d, T).reduce((s, t) => s + t.amount, 0) : null, 'freiwillig') : ''}
  ${a && ACCT.includes(k) ? `<label class="chk gap"><input type="checkbox" name="fix" ${k === 'bar' ? 'checked' : ''}><span class="t">Unterschied zum bisherigen Stand als „Nicht zugeordnet“ eintragen</span></label>` : ACCT.includes(k) ? '<p class="sub gap">Beim Eintragen wählst du dann, von welchem Konto bezahlt wurde.'+ (k === 'bar' ? ' Kurz geht es auch so: „8 Bäcker bar“.' : '') + '</p>' : ''}${recs.length ? `<label><span>${debt ? 'Wird abbezahlt mit' : 'Bekommt automatisch Geld von'}</span><select name="feed"><option value="">nichts</option>${recs.map(r => `<option value="${r.id}" ${r.id === fd ? 'selected' : ''}>${esc(r.name)}, ${eur0(Math.abs(r.amount))} ${FREQ[r.freq]}</option>`).join('')}</select></label>` : ''}
  ${ERR}<button class="btn">Speichern</button>${a ? `<details><summary>Frühere Werte</summary><ul class="calcl">${[...a.vals].sort((x, y) => x.d < y.d ? 1 : -1).slice(0, 12).map(p => `<li><span>${dLong(p.d)}</span><span>${eur(p.v)}</span>${a.vals.length > 1 ? `<button type="button" class="link" data-a="asset-valdel" data-v="${p.d}" aria-label="Wert vom ${dLong(p.d)} löschen">Löschen</button>` : ''}</li>`).join('')}</ul></details><button type="button" class="btn sec" data-a="asset-gone">${debt ? 'Ist abbezahlt' : 'Verkauft oder aufgelöst'}</button><button type="button" class="btn del" data-a="asset-del">Mit Verlauf löschen</button>` : ''}</form>`);
}
function allSheet() {
  const T = today(), l = S.assets.filter(a => assetValue(S, a, T) !== null);
  sheet('Werte aktualisieren', `<form id="allF" class="f"><p class="sub">Trag nur ein, was sich geändert hat. Bei Posten mit Stückzahl genügt der Kurs.</p>${l.map(a => { const v = valNow(a); return `<label class="two mid"><span class="t">${esc(a.name)}${a.qty ? `<small>${qtyText(a.qty)} Stück, Kurs</small>` : ''}</span><input name="v_${a.id}" inputmode="decimal" autocomplete="off" placeholder="${shy(a.qty ? Math.round(v / a.qty) : v)}"></label>`; }).join('')}${ERR}<button class="btn">Speichern</button></form>`);
}
/* Konten dürfen im Minus sein, alles andere hat nur einen Betrag. */
const valNow = a => { const v = assetValue(S, a, today()) ?? a.vals[a.vals.length - 1].v; return ACCT.includes(a.kind) ? v : Math.abs(v); };
const setVal = (a, d, v) => { a.vals = [...a.vals.filter(x => x.d !== d), { d, v, ...(ACCT.includes(a.kind) ? { t: Date.now() + 1 } : {}) }].sort((x, y) => x.d < y.d ? -1 : 1); };
const A_WEALTH = {
  asset: v => assetSheet(v), 'asset-new': v => assetSheet(null, v), 'asset-for': v => assetSheet(null, 'depot', v), 'asset-all': allSheet,
  'asset-gone': () => { const id = F.asset; close(); change('Zählt ab heute nicht mehr mit', () => { S.assets.find(a => a.id === id).gone = today(); }); },
  'asset-del': () => { const id = F.asset; close(); change('Gelöscht', () => { S.assets = S.assets.filter(a => a.id !== id); }); },
  'asset-valdel': v => { const id = F.asset; close(); change('Wert gelöscht', () => { const a = S.assets.find(a => a.id === id); a.vals = a.vals.filter(x => x.d !== v); }); }
};
const SUB_WEALTH = {
  assetF: f => {
    const { asset: id, kind } = F, name = f.what.value.trim() || KIND[kind], qty = f.qty ? readNum(f.qty.value) : null, price = f.price ? readAmt(f.price.value) : null, rate = f.rate ? readNum(f.rate.value) : null, paid = f.paid ? readAmt(f.paid.value) : null, d = f.date.value, feed = f.feed?.value || null, fix = f.fix?.checked; let v = ACCT.includes(kind) && f.value.value.trim() ? parseSigned(f.value.value) ?? NaN : readAmt(f.value.value);
    if ([qty, price, rate, paid, v].some(Number.isNaN)) return showErr(f, 'Prüfe die Zahlen, zum Beispiel 1.250 oder 42,5.');
    if (price && qty) v = Math.round(price * qty);
    if (v === null) return showErr(f, qty ? 'Gib den Kurs oder den Wert ein.' : 'Gib den Wert ein.');
    if (!validIso(d) || d > today()) return showErr(f, 'Wähle ein Datum bis heute.');
    if (rate >= 100) return showErr(f, 'Prüfe den Zinssatz.');
    close(); change('Gespeichert', () => {
      let a = S.assets.find(a => a.id === id); if (!a) S.assets.push(a = { id: uid(), kind, vals: [] });
      const old = a.vals.length ? valNow(a) : null, was = a.feed || null; Object.assign(a, { name, feed, qty, rate });
      if (paid === null) delete a.paid; else a.paid = { d: today(), v: paid };
      if (fix && old !== null && v !== old && d === today()) S.tx.push({ id: uid(), date: d, amount: v - old, note: 'Nicht zugeordnet', cat: v < old ? 'sonst' : 'einnahme', c: Date.now(), acc: a.id });
      if (old === null || v !== old || d !== today() || was !== feed) setVal(a, d, v);
    });
  },
  allF: f => {
    const up = []; for (const a of S.assets) { const i = f['v_' + a.id]; if (!i) continue; const v = ACCT.includes(a.kind) && i.value.trim() ? parseSigned(i.value) ?? NaN : readAmt(i.value); if (Number.isNaN(v)) return showErr(f, `Prüfe den Betrag bei ${a.name}.`); up.push([a.id, v === null ? null : a.qty ? Math.round(v * a.qty) : v]); }
    close(); change('Werte aktualisiert', () => { for (const [id, v] of up) { const a = S.assets.find(a => a.id === id); setVal(a, today(), v ?? valNow(a)); } });
  }
};
