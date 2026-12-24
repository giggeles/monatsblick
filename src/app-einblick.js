/* Oberfläche Einblicke: Zifferblatt, Kurz-Check, Kalender, Auswertung, Berichte, Sammlungen, Zukunft. Gerechnet wird in einblick.js. */
const dw = d => `<span class="dw"><b>${+d.slice(8)}</b><small>${df({ month: 'short' })(d).replace('.', '')}</small></span>`;
const nDays = n => n === 1 ? '1 Tag' : `${n} Tage`, monthOf = ym => df({ month: 'long' })(ym + '-15');
const infoLine = (k, f, t, sub, a, v = '') => `<li><button class="row" data-a="${a}" data-v="${v}">${tile(k, f)}<span class="m"><b>${t}</b><small>${sub}</small></span>${ic('r')}</button></li>`;
function drawAll() { if ($('#line')) drawLine(); if ($('#wline')) drawWealth(); if ($('#curve')) drawCurve(); if ($('#flow')) drawFlow(); if ($('#fut')) drawFuture(); }

/* ---- Startseite: der Monat als Zifferblatt ---- */
let LASTU = null;
function homeDial(none) {
  const T = today(), ym = ymNow(), p = paceOf(S, ym, T), s = p.s, D = daysOf(S, ym, T), now = D.findIndex(d => d.date === T), over = s.free < 0, inc = s.income + s.incomeOpen, bal = balanceNow(S, T), plan = s.current && s.free > 0 ? reservedOf(S, ym, T) : 0, bars = accountsOf(S).filter(a => a.kind === 'bar'), cash = bars.length ? sumBy(bars, a => assetValue(S, a, T)) : null;
  const per = s.current && s.free > 0 ? Math.floor(s.free / s.daysLeft / 100) * 100 : 0, num = eur0(Math.abs(s.free)), lab = over ? 'Zu viel verplant' : s.daysLeft ? 'Noch frei' : 'Übrig', left = !s.daysLeft ? 'abgeschlossen' : !s.current ? nDays(s.daysLeft) : s.daysLeft === 1 ? 'letzter Tag' : `noch ${s.daysLeft} Tage`;
  const say = none ? 'Mit diesen Schritten rechnet die App los.' : !inc && s.current ? 'Für diesen Monat fehlt noch ein Einkommen.' : over ? (s.daysLeft ? `<b>${num}</b> mehr verplant, als reinkommt.` : `Es hat <b>${num}</b> mehr gekostet, als reinkam.`) : !s.current ? '' : Math.abs(p.ahead) < Math.max(500, p.pot * .02) ? 'Du liegst <b>genau im Plan</b>.' : p.ahead > 0 ? `Du liegst <b>${eur0(p.ahead)} unter Plan</b>.` : `Du gibst schneller aus, als der Monat vergeht. Mit <b>${eur0(per)} am Tag</b> kommst du bis ${dShort(s.to)} aus.`;
  const marks = D.flatMap((d, i) => d.open.length ? [[i, d.open.some(r => INCOME.includes(r.cat))]] : []);
  return `<button class="dial" data-a="tab" data-v="cal" aria-label="${lab} ${num}${per ? `, ${eur0(per)} am Tag` : ''}, ${left}. Kalender öffnen">${dialSvg({ days: D.map(d => +d.date.slice(8)), now, used: none ? 0 : p.used, marks, over })}<span class="in"><span class="lab">${lab}</span><span class="big num" style="--n:${num.length}">${num}</span>${per ? `<span class="per">${eur0(per)} am Tag</span>` : ''}<span class="win">${left}</span></span></button>
  ${say ? `<p class="say">${say}</p>` : ''}${plan ? `<p class="sub mitte-t">${plan <= s.free ? `${eur0(plan)} davon sind für deine Budgets gedacht${s.free - plan >= 100 ? `, <b>${eur0(s.free - plan)}</b> sind ganz frei` : ''}.` : `Deine Budgets würden noch ${eur0(plan)} brauchen, das ist mehr als frei ist.`}</p>` : ''}${bal !== null && s.current ? `<p class="sub mitte-t">Kontostand heute ${eur(bal)}${cash === null ? '' : `, Bargeld ${eur(cash)}`}</p>` : ''}`;
}
/* Einmalige Erklärung, zählt nicht zu den höchstens drei Hinweisen. */
const dialIntro = () => S.dismissed.blatt ? '' : `<div class="hint"><div class="m">${tile('home', 'messing')}<p>So liest du das Blatt: Messing ist dein freies Geld, der Zeiger steht auf heute. Liegt der Zeiger auf Messing, gibst du langsamer aus, als der Monat vergeht.</p></div><div class="acts"><button class="link" data-a="dismiss" data-v="blatt">Verstanden</button></div></div>`;
/* Nach einer Eingabe wandert der Messingbogen auf den neuen Stand, beim Öffnen läuft er einmal ein. */
function sweep() {
  const e = $('.dial .rest'), ym = ymNow(); if (!e) { LASTU = null; return; }
  const u = +e.dataset.u, was = !LASTU ? 1 : LASTU.ym === ym ? LASTU.u : u; LASTU = { ym, u };
  if (was === u || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  e.style.cssText = restArc(was) + ';transition:none'; e.getBoundingClientRect(); e.style.cssText = restArc(u);
}
/* Was gerade eine Minute wert ist: Abschluss ansehen, Tage nachtragen, Kontostand abgleichen. */
function todoRows() {
  const T = today(), l = [], n = openDays(S, T).length, rep = dueReport(S, T), y = +T.slice(0, 4) - 1;
  if (T.slice(5, 7) === '01' && !S.closed[y] && S.tx.some(t => +t.date.slice(0, 4) === y && !t.auto)) l.push(infoLine('stat', 'messing', `Dein Jahr ${y} ist fertig`, 'Jahresbericht ansehen', 'year', y));
  if (rep) l.push(infoLine('stat', 'messing', `Dein ${monthOf(rep)} ist fertig`, 'Abschluss ansehen und den Rest verteilen', 'report', rep));
  if (n || balOld()) l.push(infoLine('check', 'oliv', 'Kurz-Check', n ? `${nDays(n)} ohne Eintrag` : 'Stimmt dein Kontostand noch?', 'check'));
  return l.length ? `<section><ul class="list">${l.join('')}</ul></section>` : '';
}
const balOld = () => !!S.settings.balance && daysBetween(S.settings.balance.date, today()) >= 7;

/* ---- Kurz-Check: Tag für Tag, danach einmal in der Woche der Kontostand ---- */
function startCheck() { if (S.check || !S.settings.onboarded) return false; const T = today(); S.check = { done: addDays(T, -1), since: T }; return true; }
function checkSheet(day) {
  const T = today(), l = openDays(S, T), d = day || l[0];
  if (d) return checkDay(d, l.filter(x => x > d).length);
  S.check.done = addDays(T, -1); if (daysBetween(S.check.since, T) < 0) S.check.since = T;
  if (balOld()) return checkBal();
  UI.ck = null; close(); save(); LASTU = null; render(); toast(`Alles auf Stand${S.check.since < T ? `, vollständig seit ${dLong(S.check.since)}` : ''}`);
}
function checkDay(d, rest) {
  UI.ck = d; const tx = S.tx.filter(t => t.date === d && !t.auto), us = usual(S, d, 6);
  F = null; sheet('Kurz-Check', `<h2>${dDay(d)}</h2><p class="sub">${rest ? `Danach ${rest === 1 ? 'noch ein offener Tag' : `noch ${rest} offene Tage`}` : 'Der letzte offene Tag'}</p>
  ${tx.length ? `<ul class="list">${tx.map(rowTx).join('')}</ul>` : ''}${us.length ? `<section class="kurz"><h3>${tx.length ? 'Auch noch?' : 'Wie immer?'}</h3><div class="chips wrap">${us.map(x => `<button data-a="ck-add" data-v="${esc(x.key)}">${esc(x.name)}<small>${eur(x.amount)}</small></button>`).join('')}</div></section>` : ''}
  <button class="btn sec" data-a="ck-other">Etwas anderes eintragen</button><button class="btn" data-a="ck-next">${tx.length ? 'Tag ist fertig' : 'Nichts ausgegeben'}</button>${rest > 1 ? '<button class="link mitte" data-a="scan">Lieber den Kontoauszug einlesen</button>' : ''}${rest && !tx.length ? '<button class="link mitte" data-a="ck-rest">An keinem offenen Tag etwas ausgegeben</button>' : ''}`);
}
function checkBal() {
  const b = balanceNow(S, today()); UI.ck = 'bal';
  sheet('Kurz-Check', `<form id="ckBal" class="f"><h2>Stimmt dein Kontostand?</h2><p class="sub">Nach deinen Einträgen müssten gerade <b>${eur(b)}</b> auf dem Konto sein.</p><button type="button" class="btn" data-a="ck-balok">Ja, stimmt</button><label><span>Sonst: Stand laut Banking-App in €</span><input class="amt" name="b" inputmode="text" autocomplete="off" placeholder="z. B. 1.240,50"></label>${ERR}<p class="sub gap">Den Unterschied bucht die App als „Nicht zugeordnet“. So bleibt dein Monat ehrlich, auch wenn du etwas vergessen hast.</p><button class="btn sec">Abgleichen</button></form>`);
}
/* Neuer Kontostand. Mit fix wird der Unterschied als eigene Buchung festgehalten. */
function setBalance(b, fix) {
  const T = today(), now = Date.now(), old = balanceNow(S, T), d = old === null ? 0 : b - old;
  if (fix && d) S.tx.push({ id: uid(), date: T, amount: d, note: 'Nicht zugeordnet', cat: d < 0 ? 'sonst' : 'einnahme', c: now });
  S.settings.balance = { amount: b, date: T, ts: now + 1 };
}
/* Nach dem Speichern oder Löschen zurück in den Kurz-Check. */
const backToCheck = d => { if (d) checkSheet(d); };

/* ---- Kalender ---- */
function vCal() {
  const T = today(), ym = ymNow(), D = daysOf(S, ym, T), past = D.filter(d => d.date <= T), out = d => Math.max(0, sumBy(d.tx.filter(isFree), t => -t.amount)), sum = sumBy(past, out), quiet = past.filter(d => !d.tx.some(isFree)).length, max = Math.max(...D.map(out), 1), lead = (toDate(D[0].date).getDay() + 6) % 7, open = D.flatMap(d => d.open.map(r => ({ d: d.date, r })));
  const cell = d => { const v = out(d), fix = d.tx.some(t => t.rid && !isIn(t)), fo = d.open.some(r => !INCOME.includes(r.cat)), inc = d.in > 0 || d.open.some(r => INCOME.includes(r.cat));
    return `<button class="cd${d.date === T ? ' now' : ''}${d.date > T ? ' to' : ''}" data-a="day" data-v="${d.date}" style="--h:${v ? Math.round(10 + v / max * 45) : 0}%" aria-label="${dDay(d.date)}${v ? `, ausgegeben ${eur0(v)}` : ''}${fix || fo ? ', Fixkosten' : ''}${inc ? ', Einnahme' : ''}"><b>${+d.date.slice(8)}</b><span>${v ? HIDE ? '••' : Math.round(v / 100) || '<1' : ''}</span><i>${fix || fo ? `<u class="${fix ? 'f' : 'o'}"></u>` : ''}${inc ? '<u class="e"></u>' : ''}</i></button>`; };
  return `${panel(`${monthHead()}${LISTSEG()}${hero('Am Tag im Schnitt', eur(past.length ? Math.round(sum / past.length) : 0), `<p class="sub">ohne Fixkosten, ${quiet === 1 ? '1 Tag' : `${quiet} Tage`} ganz ohne Ausgabe</p>`)}`)}
  <section><div class="cal">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(w => `<small>${w}</small>`).join('')}${'<span></span>'.repeat(lead)}${D.map(cell).join('')}</div>
  <div class="key"><span><b class="sw"></b>Ausgaben in €</span><span><u class="mk f"></u>Fixkosten</span><span><u class="mk o"></u>kommt noch</span><span><u class="mk e"></u>Einnahme</span></div></section>
  ${open.length ? `<section><div class="hd"><h2>Kommt noch</h2><span class="sub">${eur(sumBy(open, o => o.r.amount))}</span></div><ul class="list">${open.map(({ d, r }) => `<li><button class="row" data-a="edit-rec" data-v="${r.id}">${dw(d)}<span class="m"><b>${esc(r.name)}</b><small>${CATS[r.cat]}</small></span>${signed(r.amount)}</button></li>`).join('')}</ul></section>` : ''}`;
}
function daySheet(d) {
  const T = today(), tx = S.tx.filter(t => t.date === d).sort((a, b) => a.amount - b.amount), mv = S.moves.filter(m => m.date === d), up = d >= T ? upcoming(S, d, d).map(u => u.r) : [];
  sheet(dDay(d), `${tx.length || mv.length ? `<ul class="list">${tx.map(rowTx).join('')}${mv.map(rowMove).join('')}</ul>` : up.length ? '' : `<p class="empty">${d > T ? 'Für diesen Tag ist nichts geplant.' : 'An diesem Tag ist nichts eingetragen.'}</p>`}${up.length ? `<section><h3>Wird automatisch gebucht</h3><ul class="list">${up.map(r => rowRec(r, CATS[r.cat])).join('')}</ul></section>` : ''}<button class="btn" data-a="day-add" data-v="${d}">Für diesen Tag eintragen</button>`);
}

/* ---- Auswertung ---- */
const curveSay = (c, ym) => c.diff === null ? 'Ab dem zweiten Monat siehst du hier den Vergleich mit sonst.' : Math.abs(c.diff) < 500 ? `${c.now < c.n ? 'Bis heute' : 'Am Ende'} genauso viel wie sonst.` : `${c.now < c.n ? 'Bis heute' : 'Am Ende'} <b>${eur0(Math.abs(c.diff))} ${c.diff > 0 ? 'mehr' : 'weniger'}</b> als sonst.`;
function curveBlock(ym) {
  const c = monthCurve(S, ym, today()); if (!c.own.some(Boolean) && !c.usual) return '';
  return `<section><div class="hd"><h2>Tempo im Monat</h2></div><p id="curveTxt">${curveSay(c, ym)}</p><svg class="line" id="curve" data-v="${ym}" role="img" aria-label="Ausgaben ohne Fixkosten, aufaddiert über den Monat"></svg><div class="key"><span><u class="own"></u>${monthOf(ym)}, ohne Fixkosten</span>${c.usual ? `<span><u class="dash"></u>${c.months === 1 ? 'Monat davor' : `Schnitt der ${c.months} Monate davor`}</span>` : ''}</div></section>`;
}
function drawCurve() {
  const svg = $('#curve'), ym = svg.dataset.v, c = monthCurve(S, ym, today()), w = svg.clientWidth, h = 170, max = Math.max(...c.own, ...(c.usual || []), 1), x = i => 2 + (i + 1) / c.n * (w - 10), y = v => 20 + (1 - v / max) * (h - 50), path = l => `M2 ${y(0)}` + l.map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path d="M0 ${y(0)}H${w}" stroke="var(--line)"/><path d="M0 ${y(max)}H${w}" stroke="var(--line)" stroke-dasharray="2 4"/><text x="0" y="${y(max) - 6}">${eur0(max)}</text>${c.usual ? ln(path(c.usual), 'cmp') : ''}${c.own.length ? ln(path(c.own)) + dot(x(c.own.length - 1), y(c.own.at(-1))) : ''}<path id="cx" stroke="var(--ink)" visibility="hidden"/><text x="2" y="${h - 6}">${dShort(c.from)}</text><text x="${w - 2}" y="${h - 6}" text-anchor="end">${dShort(addDays(c.from, c.n - 1))}</text>`;
  svg.onpointermove = svg.onpointerdown = e => { const i = Math.max(0, Math.min(c.n - 1, Math.round((e.clientX - svg.getBoundingClientRect().left - 2) / (w - 10) * c.n) - 1)), p = $('#cx'); p.setAttribute('visibility', 'visible'); p.setAttribute('d', `M${x(i)} 14V${h - 28}`); $('#curveTxt').textContent = `${dShort(addDays(c.from, i))}: ${i < c.own.length ? eur0(c.own[i]) : 'noch offen'}${c.usual ? `, sonst ${eur0(c.usual[i])}` : ''}`; };
}
function flowBlock(ym) {
  const yr = UI.fl === 'y', y = ym.slice(0, 4), p = yr ? { from: `${y}-01-01`, to: `${y}-12-31` } : period(ym, startOf(S)), f = flow(S, p.from, p.to); if (!f.total && !f.out) return '';
  return `<section><div class="hd"><h2>Geldfluss</h2><div class="pair mini"><button data-a="fl" data-v="" aria-pressed="${!yr}">${df({ month: 'short' })(ym + '-15')}</button><button data-a="fl" data-v="y" aria-pressed="${yr}">${y}</button></div></div>
  <p class="sub">${f.inc.length ? f.inc.slice(0, 4).map(([k, v]) => `${esc(k)} ${eur0(v)}`).join(', ') : 'Noch keine Einnahmen'}${f.left < 0 ? `. ${eur0(-f.left)} kamen aus Erspartem.` : ''}</p><svg id="flow" data-v="${p.from},${p.to}" role="img" aria-label="Geldfluss: Einnahmen ${eur0(f.total)}, ausgegeben ${eur0(f.out)}, gespart ${eur0(f.save)}, übrig ${eur0(Math.max(0, f.left))}"></svg>
  <div class="key"><span><i class="s-fix"></i>Fixkosten</span><span><i class="s-spent"></i>Ausgaben</span>${f.save ? '<span><i class="s-saved"></i>Gespart</span>' : ''}${f.left > 0 ? '<span><i class="s-free"></i>Übrig</span>' : ''}</div></section>`;
}
function drawFlow() {
  const svg = $('#flow'), [a, b] = svg.dataset.v.split(','), f = flow(S, a, b), w = svg.clientWidth, top = (l, n) => l.length > n + 1 ? [...l.slice(0, n), ['rest', sumBy(l.slice(n), x => x[1])]] : l;
  const both = new Set(f.free.map(x => x[0])), name = c => !CATS[c] ? 'Weiteres' : both.has(c) && CATS[c].length < 13 ? `${CATS[c]}, fest` : CATS[c];
  const R = [...top(f.fix, 4).map(([c, v]) => [name(c), v, 'fix']), ...top(f.free, 5).map(([c, v]) => [CATS[c] || 'Weiteres', v, 'spent']), ...(f.save ? [['Gespart', f.save, 'saved']] : []), ...(f.left > 0 ? [['Übrig', f.left, 'free']] : [])], tot = sumBy(R, r => r[1]) || 1, H0 = 230, slot = r => Math.max(20, r[1] / tot * H0) + 6, H = sumBy(R, slot), rx = w - (w < 330 ? 186 : 200), gx = 10;
  let ly = (H - H0) / 2, ry = 0; const own = Math.min(1, f.total / tot) * H0;
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.style.height = H + 'px';
  svg.innerHTML = `<rect width="${gx}" y="${ly}" height="${own}" rx="1" fill="var(--messing)"/>${own < H0 ? `<rect width="${gx}" y="${ly + own + 2}" height="${H0 - own - 2}" rx="1" fill="var(--bad)"/>` : ''}` + R.map(r => { const h = Math.max(1.5, r[1] / tot * H0), s = slot(r) - 6, y = ry + (s - h) / 2, m = (gx + rx) / 2, o = `<path d="M${gx + 2} ${ly}C${m} ${ly} ${m} ${y} ${rx} ${y}V${y + h}C${m} ${y + h} ${m} ${ly + h} ${gx + 2} ${ly + h}Z" fill="var(--b-${r[2]})" opacity=".26"/><rect x="${rx}" y="${y}" width="6" height="${h}" rx="1" fill="var(--b-${r[2]})"/><text x="${rx + 14}" y="${y + h / 2 + 5}">${r[0]}</text><text class="v" x="${w}" y="${y + h / 2 + 5}" text-anchor="end">${eur0(r[1])}</text>`; ly += r[1] / tot * H0; ry += s + 6; return o; }).join('');
}
function shopBlock(ym) {
  const p = period(ym, startOf(S)), l = shops(S, p.from, p.to).slice(0, 5); if (l.length < 2) return '';
  return `<section><div class="hd"><h2>Wo es geblieben ist</h2></div><ul class="list">${l.map(x => `<li><button class="row" data-a="shop" data-v="${esc(x.name)}"><span class="m"><b>${esc(x.name)}</b><small>${x.n === 1 ? 'einmal' : `${x.n} mal, im Schnitt ${eur(Math.round(x.sum / x.n))}`}</small></span><span class="a">${eur(x.sum)}</span></button></li>`).join('')}</ul></section>`;
}

/* ---- Sammlungen ---- */
const setSpan = x => x.from ? `${dShort(x.from)}${x.to ? ` bis ${dShort(x.to)}` : ', läuft'}` : '';
function setBlock() {
  return `<section><div class="hd"><h2>Sammlungen</h2>${S.sets.length ? '<button class="link" data-a="set-edit">Neue Sammlung</button>' : ''}</div>${S.sets.length ? `<ul class="list">${[...S.sets].reverse().map(x => { const i = setInfo(S, x.id); return `<li><button class="row" data-a="set" data-v="${x.id}">${tile('reisen')}<span class="m"><b>${esc(x.name)}</b><small>${[setSpan(x), `${i.tx.length} ${i.tx.length === 1 ? 'Buchung' : 'Buchungen'}`].filter(Boolean).join(', ')}</small></span><span class="a">${eur0(i.sum)}</span></button></li>`; }).join('')}</ul>` : '<p class="sub">Was hat der Urlaub wirklich gekostet? Fasse eine Reise, einen Umzug oder ein Projekt zusammen, über alle Kategorien hinweg.</p><button class="btn sec" data-a="set-edit">Sammlung anlegen</button>'}</section>`;
}
function setSheet(id) {
  const i = setInfo(S, id), x = i.x; if (!x) return close(); const top = i.cats[0]?.[1] || 1;
  F = { setId: id }; sheet(esc(x.name), `<p class="big num" style="--n:9">${eur(i.sum)}</p><p class="sub">${[setSpan(x), i.tx.length ? `${eur(i.perDay)} am Tag` : 'noch keine Buchung'].filter(Boolean).join(', ')}</p>
  ${x.limit ? `<div class="bar"><i style="--c:${i.sum > x.limit ? 'var(--bad)' : 'var(--b-fix)'};width:${Math.max(0, Math.min(100, i.sum / x.limit * 100))}%"></i></div><p class="sub">${i.sum > x.limit ? `${eur0(i.sum - x.limit)} über` : `${eur0(x.limit - i.sum)} übrig von`} deinem Rahmen${i.sum > x.limit ? ` von ${eur0(x.limit)}` : ` ${eur0(x.limit)}`}</p>` : ''}
  ${i.cats.length ? `<section>${i.cats.map(([c, v]) => `<div class="bud"><div class="l"><b>${CATS[c]}</b><span>${eur(v)}</span></div><div class="bar"><i style="--c:${COL[c]};width:${v / top * 100}%"></i></div></div>`).join('')}</section>` : ''}
  <button class="btn" data-a="set-add">Eintragen</button><button class="btn sec" data-a="set-edit" data-v="${id}">Sammlung ändern</button>${i.tx.length ? `<section><h3>Buchungen</h3><ul class="list">${i.tx.slice(0, 200).map(t => rowTx(t).replace('<small>', `<small>${dShort(t.date)}, `)).join('')}</ul></section>` : ''}`);
}
function setEdit(id) {
  const x = S.sets.find(s => s.id === id); F = { setId: id };
  sheet(x ? 'Sammlung ändern' : 'Neue Sammlung', `<form id="setF" class="f"><label><span>Name</span><input name="what" maxlength="60" autocomplete="off" value="${esc(x?.name)}" placeholder="z. B. Portugal im Mai"></label><div class="two"><label><span>Von, freiwillig</span><input type="date" name="from" value="${x?.from || ''}"></label><label><span>Bis</span><input type="date" name="to" value="${x?.to || ''}"></label></div>${moneyIn('limit', 'Rahmen in €, freiwillig', x?.limit, 'z. B. 800')}
  <p class="sub gap">Mit Zeitraum ordnet die App neue Ausgaben dieser Tage von selbst zu.</p><label class="chk"><input type="checkbox" name="all" ${x ? '' : 'checked'}><span class="t">Auch schon eingetragene Ausgaben aus der Zeit</span></label>${ERR}<button class="btn">Speichern</button>${x ? '<button type="button" class="btn del" data-a="set-del">Sammlung auflösen</button>' : ''}</form>`);
}
/* Feld im Blatt „Eintragen“ */
const setField = () => !S.sets.length || F.goal || !['new', 'tx'].includes(F.mode) ? '' : `<label><span>Sammlung</span><select name="set"><option value="">keine</option>${S.sets.map(x => `<option value="${x.id}" ${x.id === (F.obj ? F.obj.set : F.set || setFor(S, F.date)?.id) ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`;
const setSync = f => { if (f?.set && F.mode === 'new' && !F.touched.set && !F.set) f.set.value = setFor(S, f.date.value)?.id || ''; };

/* ---- Verträge: Abo-Check ---- */
function aboBlock() {
  const T = today(), l = S.rec.filter(r => ['abos', 'netz'].includes(r.cat) && r.amount < 0 && (!r.until || r.until >= T)), sum = -sumBy(l, perMonth) * 12, up = priceChanges(S, T); if (!l.length && !up.length) return '';
  return `<section><div class="hd"><h2>Abo-Check</h2></div>${l.length ? `<p>${l.length === 1 ? `<b>${esc(l[0].name)}</b> kostet` : 'Abos, Handy und Internet kosten'} dich <b>${eur0(sum)}</b> im Jahr.</p>` : ''}${up.length ? `<ul class="list">${up.map(p => `<li><button class="row" data-a="edit-rec" data-v="${p.r.id}">${tile('stat', p.year > 0 ? 'rot' : 'oliv')}<span class="m"><b>${esc(p.r.name)}</b><small>${p.d > T ? 'ab' : 'seit'} ${dShort(p.d)} ${eur(p.to)} statt ${eur(p.from)}</small></span><span class="a ${p.year > 0 ? 'neg' : 'pos'}">${HIDE ? '' : p.year > 0 ? '+' : ''}${eur0(p.year)}<small class="sub">im Jahr</small></span></button></li>`).join('')}</ul>` : '<p class="sub gap">Wird ein Vertrag teurer, steht es hier.</p>'}</section>`;
}

/* ---- Vermögen: Notgroschen und Zukunft ---- */
function runwayBlock() {
  const r = runway(S, today()); if (!r) return '';
  return `<section><div class="hd"><h2>Notgroschen</h2></div><p>Ohne Einkommen reicht dein verfügbares Geld <b>${r.n >= 24 ? 'über zwei Jahre' : HIDE ? '••• Monate' : `${r.n.toFixed(1).replace('.', ',')} Monate`}</b>.</p><div class="bar tick"><i style="--c:var(--b-saved);width:${Math.min(100, r.n / 12 * 100).toFixed(1)}%"></i></div><p class="mix lin"><span>0</span><span>3</span><span>6</span><span>9</span><span>12</span></p><p class="sub">${eur0(r.cash)} auf Konten und in Sparzielen, bei ${eur0(r.month)} Ausgaben im Monat. Die Skala zählt Monate.</p></section>`;
}
const FU = () => UI.fu ||= { extra: 0, ret: 3, years: 10 };
function futureBlock() {
  if (!wealthAt(S, today()).length) return ''; const o = FU(), rg = (id, t, v, a, b, s) => `<label class="rg"><span>${t}<b id="${id}T"></b></span><input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`;
  return `<section><div class="hd"><h2>Wenn es so weitergeht</h2></div><p id="futTxt"></p><svg class="line" id="fut" role="img" aria-label="Mögliche Entwicklung deines Vermögens"></svg><div class="key"><span><u class="own"></u>mit Rendite</span><span><u class="dash"></u>nur eingezahlt</span></div>
  ${rg('fx', 'Zusätzlich sparen im Monat', o.extra / 100, 0, 1000, 25)}${rg('fr', 'Angenommene Rendite im Jahr', o.ret, 0, 8, .5)}${rg('fy', 'Zeitraum', o.years, 1, 30, 1)}<p class="sub gap">Gerechnet mit deinen Sparraten und einer gleichbleibenden Rendite auf Depot, Krypto und Altersvorsorge. Echte Kurse schwanken, die Inflation ist nicht abgezogen. Das ist keine Vorhersage und keine Empfehlung.</p></section>`;
}
function drawFuture() {
  const svg = $('#fut'), o = FU(), f = future(S, today(), o), w = svg.clientWidth, h = 170, vs = f.pts.flatMap(p => [p.v, p.paid]), hi = Math.max(...vs), lo = Math.min(...vs, hi), sp = hi - lo || 1, n = f.pts.length - 1, x = m => 2 + m / n * (w - 12), y = v => 24 + (hi - v) / sp * (h - 58), path = k => 'M' + f.pts.map(p => `${x(p.m).toFixed(1)} ${y(p[k]).toFixed(1)}`).join('L');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path d="M0 ${h - 26}H${w}" stroke="var(--line)"/>${ln(path('paid'), 'cmp')}${ln(path('v'))}${dot(x(n), y(f.end))}<text x="2" y="${h - 7}">heute ${eur0(f.start)}</text><text x="${w - 2}" y="${h - 7}" text-anchor="end">${+today().slice(0, 4) + o.years}</text>`;
  $('#futTxt').innerHTML = `In ${o.years === 1 ? 'einem Jahr' : `${o.years} Jahren`} etwa <b>${eur0(Math.round(f.end / 10000) * 10000)}</b>${f.gain >= 5000 ? `, davon ${eur0(Math.round(f.gain / 10000) * 10000)} durch Rendite` : ''}. Du legst dafür ${eur0(f.rate)} im Monat zurück.`;
  $('#fxT').textContent = eur0(o.extra); $('#frT').textContent = `${String(o.ret).replace('.', ',')} %`; $('#fyT').textContent = o.years === 1 ? '1 Jahr' : `${o.years} Jahre`;
}

/* ---- Monatsabschluss und Jahresbericht: Seiten zum Wischen ---- */
function reportBlock() {
  const T = today(), c = cur(), y = +T.slice(0, 4), l = [1, 2, 3, 4, 5, 6].map(i => shiftMonth(c, -i)).map(ym => ({ ym, s: summary(S, ym, T) })).filter(m => m.s.tx.length), ys = [y, y - 1, y - 2].filter(j => S.tx.some(t => +t.date.slice(0, 4) === j)); if (!l.length) return '';
  return `<section><div class="hd"><h2>Berichte</h2></div><ul class="list">${ys.map(j => infoLine('stat', 'messing', `Jahr ${j}`, j === y ? 'bisher' : 'ganzes Jahr', 'year', j)).join('')}${l.map(({ ym, s }) => { const left = s.income - s.fix - s.spent - s.saved; return infoLine('home', 'oliv', mName(ym), left >= 0 ? `${eur0(left)} übrig` : `${eur0(-left)} im Minus`, 'report', ym); }).join('')}</ul></section>`;
}
function pager(title, pages, key) {
  F = { rep: key }; sheet(title, `<div class="pages" id="pages">${pages.map((p, i) => `<div class="page" role="group" aria-label="Seite ${i + 1} von ${pages.length}">${p}</div>`).join('')}</div><div class="pgf"><span class="skal" aria-hidden="true">${pages.map(() => '<i></i>').join('')}</span><button class="btn" data-a="pg-next">Weiter</button></div>`); pgSync();
}
const pgAt = () => { const p = $('#pages'); return Math.round(p.scrollLeft / (p.clientWidth || 1)); };
function pgSync() { const i = pgAt(), l = $$('.skal i'); l.forEach((e, k) => e.classList.toggle('on', k === i)); $('[data-a=pg-next]').textContent = i === l.length - 1 ? 'Fertig' : 'Weiter'; }
const repRow = (c, t, v, cls = '') => `<li><span>${c ? `<i class="s-${c}"></i>` : ''}${t}</span><b class="${cls}">${v}</b></li>`;
/* Abweichung von sonst: links weniger, rechts mehr */
const diffRow = (d, max) => `<div class="dv"><div class="l"><b>${CATS[d.c]}</b><span>${d.d > 0 ? `${eur0(d.d)} mehr` : `${eur0(-d.d)} weniger`}</span></div><div class="dvb"><i class="${d.d > 0 ? 'up' : 'dn'}" style="width:${(Math.abs(d.d) / max * 50).toFixed(1)}%"></i></div></div>`;
const priceText = p => `<b>${esc(p.r.name)}</b> kostet jetzt ${eur(p.to)} statt ${eur(p.from)}.`;
function reportSheet(ym) {
  const T = today(), r = report(S, ym, T), s = r.s, D = daysOf(S, ym, T), pot = s.income - s.fix - s.saved, num = eur0(Math.abs(r.left)), l = r.diffs.filter(d => Math.abs(d.d) >= 500).slice(0, 5), max = l.length ? Math.abs(l[0].d) : 1, all = r.usual === null ? null : r.out - r.usual, due = !S.closed[ym] && ym === shiftMonth(cur(), -1);
  const p1 = `<div class="dial">${dialSvg({ days: D.map(d => +d.date.slice(8)), used: pot > 0 ? s.spent / pot : 1, over: r.left < 0 })}<span class="in"><span class="lab">${r.left < 0 ? 'Im Minus' : 'Übrig'}</span><span class="big num" style="--n:${num.length}">${num}</span></span></div><ul class="rl">${repRow('', 'Eingenommen', eur(s.income))}${repRow('fix', 'Fixkosten', eur(s.fix))}${repRow('spent', 'Sonst ausgegeben', eur(s.spent))}${s.saved ? repRow('saved', 'Gespart', eur(s.saved)) : ''}</ul>`;
  const p2 = `<h2>Was anders war</h2><p>${all === null ? 'Beim nächsten Mal siehst du hier den Vergleich mit den Monaten davor.' : Math.abs(all) < 1000 ? 'Unterm Strich hast du so viel ausgegeben wie sonst.' : `Unterm Strich hast du <b>${eur0(Math.abs(all))} ${all > 0 ? 'mehr' : 'weniger'}</b> ausgegeben als sonst.`}</p>${r.usual !== null && l.length ? `<div class="gap">${l.map(d => diffRow(d, max)).join('')}</div><p class="sub">Verglichen mit ${r.months === 1 ? 'dem Monat' : `dem Schnitt der ${r.months} Monate`} davor.</p>` : ''}`;
  const p3 = `<h2>Wo es geblieben ist</h2>${r.shops.length ? `<ul class="rl">${r.shops.slice(0, 5).map(x => repRow('', `${esc(x.name)}${x.n > 1 ? `, ${x.n} mal` : ''}`, eur(x.sum))).join('')}</ul>` : ''}${r.big ? `<p class="gap">Größte einzelne Ausgabe: <b>${esc(r.big.note || CATS[r.big.cat])}</b> mit ${eur(-r.big.amount)}.</p>` : ''}<p class="gap">An <b>${nDays(r.free).replace('Tage', 'Tagen')}</b> hast du außer Fixkosten nichts ausgegeben.</p>`;
  const p4 = `<h2>Das große Ganze</h2><ul class="rl">${r.rate !== null ? repRow('', 'Nicht ausgegeben', HIDE ? '••• %' : `${Math.round(r.rate * 100)} %`, r.rate < 0 ? 'neg' : '') : ''}${r.fixShare !== null ? repRow('', 'Fixkosten vom Einkommen', HIDE ? '••• %' : `${Math.round(r.fixShare * 100)} %`) : ''}${r.prev ? repRow('', `Ausgegeben im ${monthOf(shiftMonth(ym, -1))}`, eur(r.prev.fix + r.prev.spent)) : ''}${r.wealth !== null ? repRow('', 'Vermögen', plus(r.wealth), r.wealth > 0 ? 'pos' : r.wealth < 0 ? 'neg' : '') : ''}</ul>${r.prices.map(p => `<p class="gap">${priceText(p)}</p>`).join('')}`;
  const cut = Math.floor(r.left / 1000) * 1000, p5 = r.left >= 1000 ? `<h2>Was machst du mit dem Rest?</h2><p>Es sind <b>${eur(r.left)}</b> übrig. Entscheide es jetzt, dann verschwindet das Geld nicht im nächsten Monat.</p>${S.goals.length ? `${moneyIn('repAmt', 'Betrag in €', cut)}<p class="sub gap">Zurücklegen für</p><div class="chips wrap">${S.goals.map(g => `<button data-a="rep-save" data-v="${g.id}">${esc(g.name)}</button>`).join('')}</div><p class="sub">Die App bucht es als gespart. Überwiesen wird nichts, das machst du bei deiner Bank.</p>` : '<button class="btn sec" data-a="goal">Sparziel anlegen</button>'}`
    : `<h2>Und jetzt?</h2><p>${r.left < 0 ? `Es hat <b>${eur(-r.left)}</b> mehr gekostet, als reinkam.` : 'Der Monat ging genau auf.'} ${l.find(d => d.d > 0) && r.usual !== null ? `Am meisten zugelegt hat <b>${CATS[l.find(d => d.d > 0).c]}</b>. Ein Budget dafür hilft dir, es früher zu merken.` : 'Ein Budget für die größte Kategorie hilft dir, es früher zu merken.'}</p><button class="btn sec" data-a="budgets">Budgets ansehen</button>`;
  pager(mName(ym), [p1, p2, p3, p4, ...(due ? [p5] : [])], ym);
}
function yearSheet(y) {
  y = +y; const r = yearReport(S, y, today()), f = r.f, left = f.total - f.out, max = Math.max(...r.months.flatMap(m => [m.in, m.out]), 1), top = r.cats[0]?.[1] || 1, best = r.months.filter(m => m.out && m.ym < today().slice(0, 7)).sort((a, b) => a.out - b.out)[0];
  const p1 = `<h2>${y === +today().slice(0, 4) ? 'Dein Jahr bisher' : 'Dein Jahr'}</h2><div class="cols">${r.months.map(m => `<div aria-label="${monthOf(m.ym)}: ausgegeben ${eur0(m.out)}, eingenommen ${eur0(m.in)}"><span class="p"><i style="height:${Math.max(0, m.out / max * 96)}%"></i>${m.in ? `<u style="bottom:${m.in / max * 96}%"></u>` : ''}</span><span>${monthOf(m.ym)[0]}</span></div>`).join('')}</div><div class="key"><span><i></i>Ausgaben</span><span><u></u>Einnahmen</span></div><ul class="rl gap">${repRow('', 'Eingenommen', eur0(f.total))}${repRow('', 'Ausgegeben', eur0(f.out))}${repRow('', left < 0 ? 'Aus Erspartem' : 'Gespart oder übrig', eur0(Math.abs(left)), left < 0 ? 'neg' : 'pos')}</ul>`;
  const p2 = `<h2>Wofür</h2>${r.cats.slice(0, 7).map(([c, v]) => `<div class="bud"><div class="l"><b>${CATS[c]}</b><span>${eur0(v)}</span></div><div class="bar"><i style="--c:${COL[c]};width:${v / top * 100}%"></i></div></div>`).join('')}`;
  const p3 = `<h2>Orte und Ausreißer</h2><ul class="rl">${r.shops.slice(0, 5).map(x => repRow('', `${esc(x.name)}${x.n > 1 ? `, ${x.n} mal` : ''}`, eur0(x.sum))).join('')}</ul>${r.big ? `<p class="gap">Größte einzelne Ausgabe: <b>${esc(r.big.note || CATS[r.big.cat])}</b> mit ${eur(-r.big.amount)}.</p>` : ''}${best && r.active > 1 ? `<p class="gap">Am sparsamsten war der <b>${monthOf(best.ym)}</b> mit ${eur0(best.out)}.</p>` : ''}`;
  const p4 = `<h2>Das große Ganze</h2><ul class="rl">${f.total ? repRow('', 'Nicht ausgegeben', HIDE ? '••• %' : `${Math.round(left / f.total * 100)} %`) : ''}${r.active ? repRow('', 'Ausgaben je Monat', eur0(Math.round(f.out / r.active))) : ''}${r.bonus ? repRow('', 'Sonderzahlungen', eur0(r.bonus)) : ''}${r.wealth !== null ? repRow('', 'Vermögen', plus(r.wealth), r.wealth > 0 ? 'pos' : r.wealth < 0 ? 'neg' : '') : ''}</ul>${r.prices.map(p => `<p class="gap">${priceText(p)}</p>`).join('')}<button class="btn sec" data-a="year-tax" data-v="${y}">Weiter zur Steuer ${y}</button>`;
  pager(`Jahr ${y}`, [p1, p2, p3, p4], y === +today().slice(0, 4) ? '' : String(y));
}

/* ---- Budgets umschichten ---- */
function shiftSheet() {
  const l = budgetsOf(S, ymNow(), today()), op = sel => l.map(b => `<option value="${b.c}" ${b.c === sel ? 'selected' : ''}>${CATS[b.c]}, ${b.left < 0 ? `${eur0(-b.left)} drüber` : `${eur0(b.left)} übrig`}</option>`).join(''), s = [...l].sort((a, b) => a.left - b.left), need = s[0].left < 0 ? -s[0].left : null;
  sheet('Umschichten', `<form id="shiftF" class="f"><p class="sub">Verschiebt Geld zwischen zwei Budgets, nur in diesem Monat.</p><label><span>Von</span><select name="from">${op(s.at(-1).c)}</select></label><label><span>Nach</span><select name="to">${op(s[0].c)}</select></label>${moneyIn('sum', 'Betrag in €', need)}${ERR}<button class="btn">Umschichten</button></form>`);
}

/* ---- Mehrere Zeilen auf einmal ---- */
function linesSheet() {
  UI.ck = null; F = { lines: 1 };
  sheet('Mehrere eintragen', `<form id="linesF" class="f"><p class="sub">Eine Ausgabe je Zeile, getippt oder eingefügt, zum Beispiel aus deinen Notizen.</p><label><span>Zeilen</span><textarea name="t" autocomplete="off" placeholder="12,50 Rewe gestern&#10;4,20 Bäcker&#10;38 Tanken 21.12."></textarea></label><div id="linesP"></div>${ERR}<button class="btn">Eintragen</button></form>`);
  $('#linesF').t.focus();
}
function linesPreview() {
  const l = parseLines($('#linesF').t.value, today(), S);
  $('#linesP').innerHTML = l.length ? `<ul class="list">${l.map(x => `<li><div class="row">${tile(x.cat)}<span class="m"><b>${esc(x.note || CATS[x.cat])}</b><small>${x.amount === null ? 'Betrag fehlt, wird übersprungen' : x.dup ? 'steht schon drin, wird übersprungen' : `${dShort(x.date)}, ${CATS[x.cat]}${x.acc ? `, ${esc(accName(x.acc))}` : ''}`}</small></span>${x.amount === null ? '' : signed(x.amount)}</div></li>`).join('')}</ul>` : '';
}

/* ---- Einstellungen ---- */
const lookSettings = () => `<section><h2>Zifferblatt</h2><div class="chips wrap" role="group" aria-label="Farbe">${[['oliv', 'Oliv'], ['anthrazit', 'Anthrazit'], ['nachtblau', 'Nachtblau']].map(([k, t]) => `<button data-a="dial" data-v="${k}" aria-pressed="${S.settings.dial === k}">${t}</button>`).join('')}</div></section>`;
const remindSettings = () => `<section><h2>Erinnern lassen</h2><p class="sub">Diese App kann von sich aus keine Mitteilungen schicken, weil dafür ein Server nötig wäre. Dein iPhone kann es selbst, mit der App Kurzbefehle.</p>
  <details><summary>Zahlungen mit Apple Pay mitschreiben</summary><ol><li>Öffne <b>Kurzbefehle</b>, tippe auf <b>Automation</b> und dann auf das Plus.</li><li>Wähle <b>Wallet</b>, auf älteren iPhones heißt es <b>Transaktion</b>. Dann deine Karten und <b>Sofort ausführen</b>.</li><li>Lege eine leere Automation an und füge <b>An Notiz anhängen</b> hinzu. In den Text kommen aus der Kurzbefehl-Eingabe <b>Betrag</b> und <b>Händler</b>, dahinter das <b>Aktuelle Datum</b> im kurzen Format.</li><li>Einmal in der Woche kopierst du die Notiz und fügst sie hier unter <b>Mehrere eintragen</b> ein. Was schon drinsteht, überspringt die App.</li></ol><p class="sub">Schau kurz drüber: Manchmal fehlt eine Zahlung, und auch abgelehnte können dabei sein. Je nach iOS-Version heißen die Punkte etwas anders.</p></details>
  <details><summary>Jeden Abend kurz erinnern</summary><ol><li>Öffne <b>Kurzbefehle</b>, tippe auf <b>Automation</b> und dann auf das Plus.</li><li>Wähle <b>Tageszeit</b>, zum Beispiel 20:30 Uhr, täglich, <b>Sofort ausführen</b>.</li><li>Füge die Aktion <b>Mitteilung anzeigen</b> hinzu und schreib: Kurz-Check.</li></ol></details><button class="btn sec" data-a="lines">Mehrere eintragen</button></section>`;

const A_EINBLICK = {
  check: () => checkSheet(), day: daySheet, report: reportSheet, year: yearSheet, set: setSheet, 'set-edit': setEdit, shift: shiftSheet, lines: linesSheet,
  'ck-add': v => { const d = UI.ck, x = usual(S, d, 6).find(x => x.key === v); if (x) change('Eingetragen', () => { S.tx.push({ id: uid(), date: d, amount: -x.amount, note: x.name, cat: x.cat, c: Date.now(), ...(x.acc ? { acc: x.acc } : {}), ...(setFor(S, d) ? { set: setFor(S, d).id } : {}) }); }); checkSheet(d); },
  'ck-other': () => entry({ date: UI.ck, touched: { date: 1 } }),
  'ck-next': () => { const T = today(); if (daysBetween(S.check.done, T) > 15) S.check.since = addDays(T, -14); S.check.done = UI.ck; save(); render(); checkSheet(); },
  'ck-rest': () => { S.check.done = addDays(today(), -1); save(); render(); checkSheet(); },
  'ck-balok': () => { const b = balanceNow(S, today()); setBalance(b); checkSheet(); },
  'day-add': v => entry({ date: v, touched: { date: 1 } }),
  usual: v => { const x = usual(S, today(), 3).find(x => x.key === v), s = setFor(S, today()); close(); if (x) change(`${x.name} eingetragen`, () => { S.tx.push({ id: uid(), date: today(), amount: -x.amount, note: x.name, cat: x.cat, c: Date.now(), ...(x.acc ? { acc: x.acc } : {}), ...(s ? { set: s.id } : {}) }); }); },
  fl: v => { UI.fl = v; const y = scrollY; render(); scrollTo(0, y); },
  shop: v => { UI.tab = 'list'; UI.cat = ''; UI.q = v; render(); scrollTo(0, 0); },
  'set-add': () => { const x = S.sets.find(s => s.id === F.setId), T = today(), d = x.from && (T < x.from || (x.to && T > x.to)) ? x.to || x.from : T; entry({ set: x.id, date: d, touched: d === T ? {} : { date: 1 } }); },
  'set-del': () => { const id = F.setId; close(); change('Sammlung aufgelöst, die Buchungen bleiben', () => { S.sets = S.sets.filter(x => x.id !== id); for (const t of S.tx) if (t.set === id) delete t.set; }); },
  'pg-next': () => { const p = $('#pages'), i = pgAt(); if (i < p.children.length - 1) return p.scrollTo({ left: (i + 1) * p.clientWidth, behavior: 'smooth' }); const k = F.rep; close(); if (k && !S.closed[k] && k < cur()) { S.closed[k] = 1; save(); render(); } },
  'rep-save': v => { const f = $('[name=repAmt]'), a = parseAmount(f.value), g = S.goals.find(g => g.id === v), k = F.rep; if (!a) return f.focus(); close(); change(`${eur(a)} für ${g.name} zurückgelegt`, () => { S.tx.push({ id: uid(), date: today(), amount: -a, note: g.name, cat: 'sparen', c: Date.now(), goal: g.id }); S.closed[k] = 1; }); },
  'year-tax': v => { close(); UI.ty = Math.max(firstTaxYear, +v); A.tab('tax'); },
  dial: v => { S.settings.dial = v; save(); render(); $$('[data-a=dial]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }
};
const SUB_EINBLICK = {
  ckBal: f => { const b = parseSigned(f.b.value); if (b === null) return showErr(f, 'Gib einen Betrag ein, zum Beispiel 1.240,50.'); const d = b - balanceNow(S, today()); change(d ? `Kontostand abgeglichen, ${eur(Math.abs(d))} nicht zugeordnet` : 'Kontostand stimmt', () => setBalance(b, true)); const t = $('#toast').innerHTML; checkSheet(); $('#toast').innerHTML = t; },
  setF: f => {
    const name = f.what.value.trim(), from = f.from.value || null, to = f.to.value || null, limit = readAmt(f.limit.value), all = f.all.checked, id = F.setId;
    if (!name) return showErr(f, 'Gib der Sammlung einen Namen.'); if (Number.isNaN(limit)) return showErr(f, 'Prüfe den Rahmen, zum Beispiel 800.'); if (to && !from) return showErr(f, 'Zum Ende fehlt noch der erste Tag.'); if (from && to && from > to) return showErr(f, 'Das Ende liegt vor dem Anfang.');
    close(); change('Sammlung gespeichert', () => { let x = S.sets.find(x => x.id === id); if (!x) S.sets.push(x = { id: uid() }); Object.assign(x, { name, from, to, limit: limit || null }); if (all && from) for (const t of S.tx) if (isFree(t) && !t.set && t.date >= from && (!to || t.date <= to)) t.set = x.id; });
  },
  shiftF: f => { const a = parseAmount(f.sum.value), x = f.from.value, y = f.to.value, ym = ymNow(); if (!a) return showErr(f, 'Gib einen Betrag ein, zum Beispiel 20.'); if (x === y) return showErr(f, 'Wähle zwei verschiedene Budgets.'); if (a > budgetsOf(S, ym, today()).find(b => b.c === x).total) return showErr(f, `So viel steckt im Budget ${CATS[x]} nicht.`); close(); change('Umgeschichtet', () => { const o = S.shift[ym] ||= {}; o[x] = (o[x] || 0) - a; o[y] = (o[y] || 0) + a; }); },
  linesF: f => { const l = parseLines(f.t.value, today(), S).filter(x => x.amount !== null && !x.dup); if (!l.length) return showErr(f, 'In keiner Zeile steht ein neuer Betrag.'); close(); change(l.length === 1 ? '1 Buchung eingetragen' : `${l.length} Buchungen eingetragen`, () => { l.forEach((x, i) => { const s = setFor(S, x.date); S.tx.push({ id: uid(), date: x.date, amount: x.amount, note: x.note, cat: x.cat, c: Date.now() + i, ...(x.acc ? { acc: x.acc } : {}), ...(s ? { set: s.id } : {}) }); }); }); }
};
document.addEventListener('input', e => {
  const t = e.target, k = { fx: 'extra', fr: 'ret', fy: 'years' }[t.id];
  if (k) { FU()[k] = +t.value * (k === 'extra' ? 100 : 1); drawFuture(); }
  else if (t.form?.id === 'linesF') linesPreview();
});
document.addEventListener('scroll', e => { if (e.target.id === 'pages') pgSync(); }, true);
