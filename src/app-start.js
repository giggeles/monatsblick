/* Oberfläche Übersicht: Monat, Jahr, Kategorie-Blatt, „Mehr zum Monat“ und die Auswahl der Karten. Gerechnet wird in core.js und einblick.js. */
/* Jeder Bereich unten hat seine Ansichten offen als Umschalter im Kopf. Nichts ist versteckt. */
const VIEWS = {
  home: [['home', 'Monat'], ['year', 'Jahr']],
  list: [['list', 'Buchungen'], ['cal', 'Kalender'], ['rec', 'Fixkosten'], ['pay', 'Gehalt']],
  wealth: [['wealth', 'Bestand'], ['trades', 'Umsätze'], ['ana', 'Analyse'], ['goals', 'Ziele'], ['calcs', 'Rechner']],
  tax: [['tax', 'Steuererklärung'], ['kap', 'Kapitalerträge']]
};
const areaOf = t => Object.keys(VIEWS).find(k => VIEWS[k].some(v => v[0] === t));
const tabs = () => { const l = VIEWS[areaOf(UI.tab)]; return `<div class="tabs n${l.length}" role="group" aria-label="Ansicht">${l.map(([k, t]) => `<button data-a="tab" data-v="${k}" aria-pressed="${UI.tab === k}">${t}</button>`).join('')}</div>`; };
/* Kopf: eine Zahl, ein Satz, höchstens drei Fakten, dazu bei Bedarf eine Kurve. */
const panel = html => `<div class="panel">${html}</div>`;
const hero = (lab, num, rest = '', neg) => `<div class="hero"><p class="lab">${lab}</p><p class="big ${neg ? 'neg' : ''}" style="--n:${num.length}">${num}</p>${rest}</div>`;
const facts = l => `<ul class="facts">${l.map(([t, v]) => `<li><span>${t}</span><b>${v}</b></li>`).join('')}</ul>`;
const sec = (t, html, more = '') => html ? `<section>${t ? `<div class="hd"><h2>${t}</h2>${more}</div>` : ''}${html}</section>` : '';
const pct = (v, all) => HIDE ? '•• %' : `${all > 0 ? Math.round(v / all * 100) : 0} %`;
const sumRow = (t, v, o = {}) => `<li><${o.a ? `button data-a="${o.a}" data-v="${o.v ?? ''}"` : 'div'} class="${o.tot ? 'tot' : ''}"><span>${t}${o.sub ? `<small>${o.sub}</small>` : ''}</span><b class="${o.cls || ''}">${v}</b></${o.a ? 'button' : 'div'}></li>`;
/* Balkenliste: Name, Betrag, Anteil. Eine Farbe, denn die Länge sagt schon alles. */
const barRow = (k, v, all, top, a = 'catsheet', m = '') => `<button class="bud" data-a="${a}" data-v="${k}" ${m ? `data-m="${m}"` : ''}><div class="l"><b>${esc(CATS[k] || k)}</b><span>${eur(v)}<small>${pct(v, all)}</small></span></div><div class="bar"><i style="width:${Math.max(.6, v / top * 100).toFixed(1)}%"></i></div></button>`;

/* ---- Monat ---- */
/* Karten der Übersicht. Reihenfolge und Auswahl liegen in settings.cards, sonst gilt diese Liste. */
const CARDS = { todo: 'Zu erledigen', cats: 'Wofür ging das Geld weg?', sum: 'Was bleibt übrig?', next: 'Kommt noch', budgets: 'Budgets', last: 'Letzte Buchungen', goals: 'Sparziele', back: 'Bekommst du noch', konto: 'Konten', areas: 'Gehalt, Steuer, Vermögen', more: 'Mehr zum Monat' };
const CARDSOFF = ['last', 'konto', 'areas'];
const cardsOn = () => { const c = S.settings.cards; return c ? c.filter(k => CARDS[k]) : Object.keys(CARDS).filter(k => !CARDSOFF.includes(k)); };
function vHome() {
  const T = today(), ym = ymNow(), s = summary(S, ym, T), none = !S.tx.length && !S.rec.length;
  const cards = none ? firstSteps() : cardsOn().map(k => CARD[k](s, ym, T)).join('');
  return `${panel(`${monthHead()}${tabs()}${homeHero(s, ym, T, none)}`)}${none ? '' : quickRow(s)}${cards}${none ? '' : '<button class="link mitte" data-a="cards">Übersicht anpassen</button>'}`;
}
const firstSteps = () => sec('So fängst du an', `<ul class="list">${[['up', 'Kontoauszug einlesen', 'PDF, CSV oder Foto. Die App trägt alles ein.', 'scan', ''], ['gehalt', 'Gehalt eintragen', 'Kommt danach jeden Monat von selbst', 'new-rec', 'Gehalt|gehalt'], ['wohnen', 'Miete und Verträge anlegen', 'Werden am Fälligkeitstag eingetragen', 'tab', 'rec'], ['sparen', 'Kontostand eintragen', 'Für die Vorschau der nächsten Wochen', 'balance', ''], ['plus', 'Erste Ausgabe eintragen', 'Mit dem Plus unten in der Mitte', 'add', '']].map(([k, t, d, a, v]) => infoLine(k, '', t, d, a, v)).join('')}</ul>`);
/* Sobald heute etwas ausgegeben ist, zählt der Rest von heute. Vorher steht dort der Tagesbetrag. */
function dayText(T) {
  const d = dayLeft(S, T); if (!d || d.spent <= 0) return ''; const morgen = d.next === null ? '' : ` Ab morgen sind es <b>${eur0(d.next)}</b> am Tag.`;
  return (d.left >= 100 ? `Heute bleiben <b>${eur0(d.left)}</b> von ${eur0(d.ration)}.` : d.left > -100 ? 'Für heute ist der Tagesbetrag genau aufgebraucht.' : `Heute waren es <b>${eur0(-d.left)}</b> mehr als die ${eur0(d.ration)} am Tag.`) + morgen;
}
function homeHero(s, ym, T, none) {
  if (none) return hero('Noch frei', eur0(0), '<p class="sub">Mit den Schritten unten rechnet die App los.</p>');
  const p = paceOf(S, ym, T), over = s.free < 0, num = eur0(Math.abs(s.free)), inc = s.income + s.incomeOpen, per = s.current && s.free > 0 ? Math.floor(s.free / s.daysLeft / 100) * 100 : 0, c = monthCurve(S, ym, T);
  const lab = over ? s.daysLeft ? 'Zu viel verplant' : `Im ${monthOf(ym)} im Minus` : s.current ? `Noch frei bis ${df({ day: 'numeric', month: 'long' })(s.to)}` : s.daysLeft ? `Voraussichtlich frei im ${monthOf(ym)}` : `Im ${monthOf(ym)} übrig`;
  /* Erst ab ein paar Ausgaben sagt der Vergleich etwas aus. */
  const plan = s.tx.filter(isFree).length < 5 ? '' : Math.abs(p.ahead) < Math.max(500, p.pot * .02) ? 'Du liegst genau im Plan.' : p.ahead > 0 ? `Bisher hast du <b>${eur0(p.ahead)}</b> weniger ausgegeben als eingeplant.` : 'Du gibst schneller aus, als der Monat vergeht.';
  const say = !inc && s.daysLeft ? 'Für diesen Monat fehlt noch ein Einkommen.' : over ? s.daysLeft ? 'Es ist mehr ausgegeben und verplant, als reinkommt.' : 'Es hat mehr gekostet, als reinkam.' : s.current ? dayText(T) || `Das sind <b>${eur0(per)}</b> am Tag für ${s.daysLeft === 1 ? 'den letzten Tag' : `die nächsten ${s.daysLeft} Tage`}. ${plan}` : c.diff !== null && !s.daysLeft ? `Ohne Fixkosten hast du ${Math.abs(c.diff) < 500 ? 'so viel ausgegeben wie sonst' : `<b>${eur0(Math.abs(c.diff))} ${c.diff > 0 ? 'mehr' : 'weniger'}</b> ausgegeben als sonst`}.` : '';
  return hero(lab, num, `${say ? `<p class="sub">${say}</p>` : ''}${facts([['Ausgegeben', eur0(s.fix + s.spent)], ['Eingenommen', eur0(s.income)], ['Gespart', eur0(s.saved)]])}${p.pot > 0 && !(s.from > T) ? `<svg class="hc" id="burn" role="img" aria-label="Freies Geld im Verlauf des Monats, von ${eur0(p.pot)} auf ${eur0(s.free)}"></svg>` : ''}`, over);
}
/* Kurve im Kopf: Wie viel vom freien Geld ist noch da? Gestrichelt: wenn es sich gleichmäßig verteilt.
   Ändert sich etwas, läuft die alte Kurve in die neue. Beim ersten Öffnen zeichnet sie sich einmal von links. */
let BURN = null;
function drawBurn() {
  const svg = $('#burn'), T = today(), ym = ymNow(), p = paceOf(S, ym, T), c = monthCurve(S, ym, T), w = svg.clientWidth, h = svg.clientHeight, foot = 26, head = 24, x = i => i / c.n * w, lo = Math.min(0, p.pot - (c.own.at(-1) || 0)), y = v => head + (p.pot - v) / (p.pot - lo) * (h - foot - head), pts = [[0, p.pot], ...c.own.map((v, i) => [i + 1, p.pot - v])], [li, lv] = pts.at(-1), lx = x(li), ly = y(lv), end = li >= c.n;
  /* „heute“ steht frei: rechts vom Punkt, sonst davor. Fällt die Kurve dort gerade, darunter. */
  const right = lx < w - 60, steep = ly - y(pts[Math.max(0, li - Math.ceil(44 / w * c.n))][1]) > 6, over = right ? p.ahead >= 0 : !steep, to = { p: pts.map(([i, v]) => [x(i), y(v)]), a: y(p.pot), b: y(0) }, key = JSON.stringify([w, h, to, end]);
  if (BURN?.svg === svg && BURN.key === key) return;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path class="d"/><path class="a"/><path class="l"/>${end ? '' : '<circle class="p" r="5"/>'}<text id="burnT" x="${end ? w - 20 : right ? lx + 9 : lx + 4}" y="${end || over ? Math.max(12, ly - 11) : ly + 23}" text-anchor="${end || !right ? 'end' : 'start'}">${end ? '' : 'heute'}</text>`;
  const el = k => $(k, svg), xy = ([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`, paint = q => {
    const l = q.p.map(xy).join('L'), z = q.p.at(-1); el('.d').setAttribute('d', `M0 ${q.a}L${w} ${q.b}`); el('.l').setAttribute('d', `M${l}`); el('.a').setAttribute('d', `M0 ${h}L${l}V${h}Z`); if (el('.p')) { el('.p').setAttribute('cx', z[0]); el('.p').setAttribute('cy', z[1]); }
  };
  const old = BURN, same = old && old.svg !== svg && !old.off && old.w === w && MO.on(), run = BURN = { svg, key, w, now: to }; paint(to);
  if (!old && MO.on()) MO.run(svg, [{ clipPath: 'inset(-9px 100% -9px 0)' }, { clipPath: 'inset(-9px -9px -9px 0)' }], 700);
  if (same) {
    /* Beide Kurven auf gleich viele Punkte bringen, dann Punkt für Punkt überblenden. */
    const K = 64, even = l => Array.from({ length: K + 1 }, (_, i) => { const px = i / K * l.at(-1)[0], n = Math.max(1, l.findIndex(q => q[0] >= px - .01)), [a, b] = [l[n - 1], l[n] || l[n - 1]], t = b[0] > a[0] ? clamp((px - a[0]) / (b[0] - a[0]), 0, 1) : 1; return [px, a[1] + (b[1] - a[1]) * t]; }), A0 = even(old.now.p), B0 = even(to.p), t0 = performance.now() + (MO.quit || MO.ghost ? 170 : 0);
    paint(old.now); MO.run(el('text'), [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], 620);
    const step = t => { if (BURN !== run || !svg.isConnected) return; const k = clamp((t - t0) / 460, 0, 1), e = 1 - (1 - k) ** 3, m = (a, b) => a + (b - a) * e; if (k >= 1) { run.now = to; return paint(to); } run.now = { p: A0.map((q, i) => [m(q[0], B0[i][0]), m(q[1], B0[i][1])]), a: m(old.now.a, to.a), b: m(old.now.b, to.b) }; paint(run.now); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  svg.onpointermove = svg.onpointerdown = e => { const i = Math.max(0, Math.min(li, Math.round((e.clientX - svg.getBoundingClientRect().left) / w * c.n))), t = $('#burnT'), r = x(i) < w * .56; t.textContent = `${i ? dShort(addDays(c.from, i - 1)) : 'Start'}: ${eur0(pts[i][1])}`; t.setAttribute('x', r ? Math.max(20, x(i) + 10) : x(i) - 10); t.setAttribute('y', Math.max(12, y(pts[i][1]) - 10)); t.setAttribute('text-anchor', r ? 'start' : 'end'); };
}
/* Der Kontoauszug ist einmal im Monat dran, nicht jeden Tag. Deshalb ist er ein Hinweis und nicht mehr der erste Knopf. */
const scanDue = () => !S.settings.imp || daysBetween(S.settings.imp, today()) >= 25;
const CARD = {
  todo: s => { if (!s.current) return ''; const l = [...todoRows(), ...homeHints()]; return l.length ? `<section class="todo">${l.slice(0, UI.all ? 99 : 3).join('')}${l.length > 3 && !UI.all ? `<button class="link" data-a="allhints">${l.length - 3 === 1 ? 'Einen weiteren Hinweis' : `${l.length - 3} weitere Hinweise`} zeigen</button>` : ''}</section>` : ''; },
  cats: (s, ym) => { const l = Object.entries(s.cats).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), all = sumBy(l, x => x[1]), n = UI.allcats ? 99 : 5; return sec('Wofür ging das Geld weg?', l.length ? l.slice(0, n).map(([k, v]) => barRow(k, v, all, l[0][1], 'catsheet', ym)).join('') + (l.length > n ? `<button class="link" data-a="allcats">Alle ${l.length} zeigen</button>` : '') : s.current ? '' : '<p class="sub">In diesem Monat gibt es keine Ausgaben.</p>'); },
  sum: s => { const inc = s.income + s.incomeOpen, sv = s.saved + s.savedOpen, plan = s.current && s.free > 0 ? reservedOf(S, ymNow(), today()) : 0; return sec('Was bleibt übrig?', `<ul class="sum">${sumRow('Einnahmen', eur(inc), { a: 'drill', v: 'income', sub: s.incomeOpen ? `${eur0(s.incomeOpen)} kommen noch` : '' })}${sumRow('− Fixkosten', eur(s.fix + s.fixOpen), { a: 'drill', v: 'fix', sub: s.fixOpen ? `${eur0(s.fixOpen)} gehen noch ab` : '' })}${sumRow('− Sonst ausgegeben', eur(s.spent), { a: 'drill', v: 'spent' })}${sv ? sumRow('− Gespart', eur(sv), { a: 'drill', v: 'saved' }) : ''}${s.reserve ? sumRow('− Reserve, bleibt liegen', eur(s.reserve), { a: 'reserve' }) : ''}${sumRow(s.free < 0 ? 'Zu viel' : s.daysLeft ? 'Noch frei' : 'Übrig', eur(s.free), { tot: 1, cls: s.free < 0 ? 'neg' : 'pos', sub: plan ? plan <= s.free ? `davon ${eur0(plan)} für deine Budgets` : `deine Budgets brauchen noch ${eur0(plan)}` : '' })}</ul>`); },
  next: (s, ym, T) => { const up = s.open.filter(o => s.current ? o.date >= T : true); return up.length ? sec('Kommt noch', `<ul class="list">${up.slice(0, 4).map(({ date, r }) => rowNext(date, r)).join('')}</ul>`, '<button class="link" data-a="tab" data-v="rec">Alle Fixkosten</button>') : ''; },
  budgets: s => budgetBlock(s),
  last: s => { const l = [...s.tx].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.c - a.c); return l.length ? sec('Letzte Buchungen', `<ul class="list">${l.slice(0, 4).map(t => rowTx(t, true)).join('')}</ul>`, `<button class="link" data-a="tab" data-v="list">Alle ${s.tx.length}</button>`) : ''; },
  goals: s => s.current ? goalBlock() : '',
  back: s => s.current ? claimBlock() : '',
  konto: s => { if (!s.current) return ''; const b = balanceNow(S, today()), l = accountsOf(S); return sec('Konten', `<ul class="sum">${sumRow('Girokonto', b === null ? 'eintragen' : eur(b), { a: 'balance' })}${l.map(a => sumRow(esc(a.name), eur(accBal(a.id)), { a: 'asset', v: a.id })).join('')}</ul>`, l.length ? '<button class="link" data-a="move">Umbuchen</button>' : ''); },
  areas: s => { if (!s.current) return ''; const y = taxNow(), r = taxYear(S, y), p = payRec(S), w = total(wealthAt(S, today())); return sec('Gehalt, Steuer, Vermögen', `<ul class="list">${infoRow('gehalt', '', 'Gehalt', p ? 'netto im Monat' : 'noch nicht eingetragen', p ? eur0(p.amount) : '', 'tab', 'pay')}${infoRow('tax', '', `Steuer ${y}`, 'Erstattung, geschätzt', r.refund != null ? eur0(r.refund) : '', 'tab', 'tax')}${infoRow('wealth', '', 'Vermögen', 'alles zusammen', eur0(w), 'tab', 'wealth')}</ul>`); },
  more: (s, ym, T) => { const p = period(ym, startOf(S)), sh = shops(S, p.from, p.to)[0], f = s.current && forecast(S, T), prev = shiftMonth(ym, -1), rep = s.current ? prev : ym, has = summary(S, rep, T).tx.length; return sec(`Mehr zum ${monthOf(ym)}`, `<ul class="list">${s.current ? infoLine('shopping', '', 'Kauf durchrechnen', 'Was ein Wunsch mit deinem Monat macht', 'buy') : ''}${infoLine('stat', '', 'Ausgaben im Vergleich', 'Tag für Tag gegen die Monate davor', 'm-curve')}${infoLine('flow', '', 'Geldfluss', 'Woher es kam und wohin es ging', 'm-flow')}${sh ? infoLine('shopping', '', 'Geschäfte', `Am meisten bei ${esc(sh.name)}, ${eur0(sh.sum)}`, 'm-shops') : ''}${s.current ? infoLine('trend', '', 'Kontostand', f ? `Tiefster Stand ${eur0(f.low.b)} am ${dShort(f.low.date)}` : 'Verlauf und Vorschau', 'm-bal') : ''}${infoLine('reisen', '', 'Projekte', S.sets.length ? `${S.sets.length === 1 ? 'eins' : S.sets.length} angelegt` : 'Urlaub oder Umzug zusammenfassen', 'm-sets')}${has ? infoLine('home', '', `Rückblick auf ${monthOf(rep)}`, 'Was anders war als sonst', 'report', rep) : ''}${s.current && !(S.settings.imp && scanDue()) ? infoLine('up', '', 'Kontoauszug oder Gehalt einlesen', S.settings.imp ? `zuletzt am ${dShort(S.settings.imp)}` : 'PDF, CSV oder Foto, auch Gehalt und Depot', 'scan') : ''}</ul>`); }
};
const rowNext = (d, r) => `<li><button class="row" data-a="edit-rec" data-v="${r.id}">${dw(d)}<span class="m"><b>${esc(r.name)}</b><small>${CATS[r.cat]}</small></span>${signed(r.amount)}</button></li>`;
/* Kontostand: bis zu zwölf Monate zurück, sechs Wochen voraus. */
function balBlock() {
  const T = today(), f = forecast(S, T), back = balanceLine(S, T); if (!f) return '<p class="sub">Trag einmal deinen Kontostand ein, dann siehst du hier Verlauf und Vorschau.</p><button class="btn" data-a="balance">Kontostand eintragen</button>';
  const lo = back.length ? back.reduce((a, p) => p.v < a.v ? p : a) : null;
  return `<p class="big">${eur(f.pts[0].b)}</p><p class="sub">heute auf dem Girokonto</p><p class="gap" id="lineTxt">In den nächsten sechs Wochen am wenigsten: ${eur(f.low.b)} am ${dShort(f.low.date)}</p><svg class="line" id="line" role="img" aria-label="Kontostand bisher und Vorschau, tiefster Stand ${eur(f.low.b)} am ${dLong(f.low.date)}"></svg>${back.length ? '<div class="key"><span><u></u>Bisher</span><span><u class="dash"></u>Vorschau</span></div>' : ''}<p class="sub">Die Vorschau rechnet mit deinen Fixkosten, ohne spontane Ausgaben. Zieh mit dem Finger über die Linie, um einzelne Tage zu sehen.${lo ? ` Tiefster Stand bisher: ${eur0(lo.v)} am ${dLong(lo.d)}.` : ''}</p><button class="btn sec" data-a="balance">Kontostand abgleichen</button>`;
}
/* Blätter hinter „Mehr zum Monat“ */
const mSheet = (t, html) => { sheet(t, html); drawAll(); };

/* ---- Eine Kategorie: dieser Monat, der Verlauf, das Budget, die Buchungen ---- */
function catSheet(k, ym) {
  const T = today(), s = summary(S, ym, T), v = s.cats[k] || 0, ms = Array.from({ length: 12 }, (_, i) => shiftMonth(ym, i - 11)).map(m => ({ m, v: Math.max(0, summary(S, m, T).cats[k] || 0) })), first = ms.findIndex(x => x.v), l = ms.slice(Math.min(first < 0 ? 11 : first, 6)), max = Math.max(...l.map(x => x.v), 1), av = averages(S, ym, T), a = av.cats[k] || 0, b = budgetsOf(S, ym, T).find(b => b.c === k), tx = s.tx.filter(t => t.cat === k).sort((a, b) => a.date < b.date ? 1 : -1);
  F = { cat: k, m: ym }; sheet(esc(CATS[k]), `<p class="sub">${mName(ym)}</p><p class="big">${eur(v)}</p>${av.n ? `<p class="sub">${a < 500 ? 'Sonst gibst du dafür selten etwas aus.' : `Sonst etwa ${eur0(a)} im ganzen Monat.`}</p>` : ''}
  ${l.length > 1 ? `<div class="cols one">${l.map(x => `<button data-a="catsheet" data-v="${k}" data-m="${x.m}" aria-pressed="${x.m === ym}" aria-label="${mName(x.m)}: ${eur(x.v)}"><span class="p"><i style="height:${(x.v / max * 100).toFixed(1)}%"></i></span><span>${l.length > 8 ? monthOf(x.m)[0] : df({ month: 'short' })(x.m + '-15').replace('.', '')}</span></button>`).join('')}</div>` : ''}
  ${b ? `<section><div class="hd"><h3>Budget</h3><button class="link" data-a="budgets">Ändern</button></div><p>${b.left < 0 ? `<b class="neg">${eur0(-b.left)} drüber</b>` : `<b>${eur0(b.left)} übrig</b>`} von ${eur0(b.total)}</p></section>` : `<button class="btn sec" data-a="budgets">Budget festlegen</button>`}
  ${tx.length ? `<section><h3>Buchungen</h3><ul class="list">${tx.slice(0, 60).map(t => rowTx(t, true)).join('')}</ul></section>` : ''}`);
}

/* ---- Jahr ---- */
function vYear() {
  const T = today(), y = UI.y ||= +T.slice(0, 4), r = yearReport(S, y, T), f = r.f, now = y === +T.slice(0, 4), done = r.months.filter(m => (m.in || m.out) && m.ym < T.slice(0, 7)), left = f.total - f.out - f.save, max = Math.max(...r.months.flatMap(m => [m.in, m.out]), 1), all = sumBy(r.cats, c => c[1]), old = Math.min(y, ...S.tx.map(t => +t.date.slice(0, 4)));
  const head = `${demoBar()}<header class="top"><div class="mon"><button class="ib" data-a="year-go" data-v="-1" aria-label="Jahr zurück" ${y <= old ? 'disabled' : ''}>${ic('l')}</button><h1>${y}</h1><button class="ib" data-a="year-go" data-v="1" aria-label="Jahr vor" ${now ? 'disabled' : ''}>${ic('r')}</button></div>${headBtns()}</header>`;
  return `${panel(`${head}${tabs()}${hero(now ? `${y} bisher ausgegeben` : `${y} ausgegeben`, eur0(f.out), `<p class="sub">${done.length > 1 ? `Im Schnitt <b>${eur0(sumBy(done, m => m.out) / done.length)}</b> im Monat${now ? ', der laufende zählt noch nicht mit' : ''}.` : 'Ab dem zweiten vollen Monat steht hier der Schnitt.'}</p>${facts([['Eingenommen', eur0(f.total)], ['Gespart', eur0(f.save)], [left < 0 ? 'Aus Erspartem' : 'Übrig', eur0(Math.abs(left))]])}`)}`)}
  ${sec('Einnahmen und Ausgaben', `<div class="cols">${r.months.map(m => `<button data-a="year-month" data-v="${m.ym}" aria-label="${mName(m.ym)}: eingenommen ${eur0(m.in)}, ausgegeben ${eur0(m.out)}"><span class="p"><i class="b" style="height:${(m.in / max * 100).toFixed(1)}%"></i><i style="height:${Math.max(0, m.out / max * 100).toFixed(1)}%"></i></span><span>${df({ month: 'short' })(m.ym + '-15').replace('.', '').slice(0, 3)}</span></button>`).join('')}</div><div class="key"><span><i class="b"></i>Einnahmen</span><span><i></i>Ausgaben</span></div>
  <details><summary>Alle Monate als Tabelle</summary><table class="tbl"><thead><tr><th>Monat</th><th>Eingenommen</th><th>Ausgegeben</th><th>Bleibt</th></tr></thead><tbody>${r.months.filter(m => m.in || m.out).map(m => `<tr><td><button data-a="year-month" data-v="${m.ym}">${monthOf(m.ym)}</button></td><td>${eur0(m.in)}</td><td>${eur0(m.out)}</td><td class="${m.in < m.out ? 'neg' : ''}">${eur0(m.in - m.out)}</td></tr>`).join('')}</tbody><tfoot><tr><td>${y}</td><td>${eur0(f.total)}</td><td>${eur0(f.out)}</td><td class="${f.total < f.out ? 'neg' : ''}">${eur0(f.total - f.out)}</td></tr></tfoot></table></details>`)}
  ${sec(`Wofür ging das Geld ${y} weg?`, r.cats.length ? r.cats.slice(0, UI.allcats ? 99 : 8).map(([k, v]) => barRow(k, v, all, r.cats[0][1], 'catsheet', now ? cur() : `${y}-12`)).join('') + (r.cats.length > 8 && !UI.allcats ? `<button class="link" data-a="allcats">Alle ${r.cats.length} zeigen</button>` : '') : '<p class="sub">Für dieses Jahr ist noch nichts eingetragen.</p>')}
  ${sec('Was bleibt übrig?', `<ul class="sum">${sumRow('Einnahmen', eur(f.total))}${sumRow('− Ausgaben', eur(f.out))}${sumRow('− Gespart und angelegt', eur(f.save))}${sumRow(left < 0 ? 'Aus Erspartem' : now ? 'Bisher übrig' : 'Übrig', eur(Math.abs(left)), { tot: 1, cls: left < 0 ? 'neg' : 'pos' })}</ul>`)}
  ${setBlock()}${r.n ? sec('', `<ul class="list">${infoLine('home', '', `Rückblick auf ${y}`, 'Orte, Ausreißer und das große Ganze', 'year', y)}${infoLine('tax', '', `Steuererklärung ${y}`, 'Was schon zusammengekommen ist', 'year-tax', y)}${infoLine('down', '', 'Als Excel-Datei speichern', 'Buchungen, Monate, Fixkosten, Depot', 'xlsx')}</ul>`) : ''}`;
}

/* ---- Übersicht anpassen ---- */
function cardsSheet() {
  const on = UI.cards ||= cardsOn(), off = Object.keys(CARDS).filter(k => !on.includes(k));
  F = { cards: 1 }; const row = (k, i) => `<li class="imp"><input type="checkbox" class="on" data-card="${k}" ${i >= 0 ? 'checked' : ''} aria-label="${CARDS[k]} zeigen"><div class="m"><b>${CARDS[k]}</b></div>${i > 0 ? `<button class="ib" data-a="card-up" data-v="${k}" aria-label="${CARDS[k]} nach oben">${ic('upp')}</button>` : ''}</li>`;
  const y = D().open ? D().scrollTop : 0; sheet('Übersicht anpassen', `<p class="sub">Wähl aus, was auf der Übersicht steht und in welcher Reihenfolge.</p><ul class="list gap">${on.map(row).join('')}${off.map(k => row(k, -1)).join('')}</ul><button class="btn" data-a="cards-save">Fertig</button><button class="btn sec" data-a="cards-reset">Zurück auf Anfang</button>`); D().scrollTop = y;
}
const reserveSheet = () => sheet('Reserve', `<form id="resF" class="f"><p class="sub">Dieser Betrag soll immer auf dem Konto bleiben. Er zählt nicht als frei.</p>${moneyIn('res', 'Reserve in €', S.settings.reserve, '0')}${ERR}<button class="btn">Speichern</button></form>`);
const A_START = {
  allhints: () => { UI.all = 1; render(); }, allcats: () => { UI.allcats = 1; render(); },
  catsheet: (v, b) => catSheet(v, b.dataset.m || ymNow()),
  'm-curve': () => mSheet('Ausgaben im Vergleich', curveBlock(ymNow()) || '<p class="empty">In diesem Monat gibt es noch keine Ausgaben.</p>'),
  'm-flow': () => mSheet('Geldfluss', flowBlock(ymNow()) || '<p class="empty">In diesem Monat gibt es noch keine Buchungen.</p>'),
  'm-shops': () => mSheet('Geschäfte', shopBlock(ymNow())), 'm-bal': () => mSheet('Kontostand', balBlock()), 'm-sets': () => mSheet('Projekte', setBlock(true)),
  'year-go': v => { UI.y += +v; render(); }, 'year-month': v => { UI.ym = periodOf(`${v}-15`, startOf(S)); UI.tab = 'home'; render(); scrollTo(0, 0); },
  cards: () => { UI.cards = null; cardsSheet(); }, 'card-up': v => { const l = UI.cards, i = l.indexOf(v); [l[i - 1], l[i]] = [l[i], l[i - 1]]; cardsSheet(); },
  'cards-save': () => { const l = UI.cards; UI.cards = null; close(); change('Übersicht angepasst', () => { S.settings.cards = l; }); }, 'cards-reset': () => { UI.cards = null; close(); change('Übersicht zurückgesetzt', () => { S.settings.cards = null; }); },
  reserve: reserveSheet
};
const SUB_START = { resF: f => { const v = readAmt(f.res.value); if (Number.isNaN(v)) return showErr(f, 'Gib einen Betrag ein, zum Beispiel 300.'); close(); change('Reserve gespeichert', () => { S.settings.reserve = v || 0; }); } };
