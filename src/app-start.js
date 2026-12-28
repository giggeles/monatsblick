/* Oberfläche Monat und Jahr: die Rechnung, die Blöcke darunter, das Kategorie-Blatt und „Seite anpassen“. Gerechnet wird in core.js und einblick.js. */
/* Drei Bereiche stehen immer oben. Alles andere öffnet sich aus ihnen heraus und hat einen Knopf zurück. */
const VIEWS = { home: ['home', 'year', 'list', 'cal', 'rec', 'pay'], wealth: ['wealth', 'trades', 'ana', 'goals', 'calcs'], tax: ['tax', 'kap'] };
const areaOf = t => Object.keys(VIEWS).find(k => VIEWS[k].includes(t));
const panel = html => `<div class="panel">${html}</div>`;
const sec = (t, html, more = '') => html ? `<section>${t ? `<div class="hd"><h2>${t}</h2>${more}</div>` : ''}${html}</section>` : '';
const pct = (v, all) => HIDE ? '•• %' : `${all > 0 ? Math.round(v / all * 100) : 0} %`;
const sumRow = (t, v, o = {}) => `<li><${o.a ? `button data-a="${o.a}" data-v="${o.v ?? ''}"` : 'div'} class="${o.tot ? 'tot' : ''}"><span>${t}${o.sub ? `<small>${o.sub}</small>` : ''}</span><b class="${o.cls || ''}">${v}</b></${o.a ? 'button' : 'div'}></li>`;

/* ---- Die Rechnung ---- */
/* Ein Posten: k Name für Zustand und Bewegung, z Vorzeichen, t Text, sub kleiner Zusatz, v Betrag, kids die Zeilen darin, more ein Knopf darunter.
   Mit a und w öffnet der Posten etwas anderes, statt aufzuklappen. Was über dem Doppelstrich steht, ergibt zusammengerechnet immer das Ergebnis. */
const isOpen = k => (UI.open ||= new Set(['home|spent', 'wealth|g1'])).has(`${UI.tab}|${k}`);
const bill = (l, fmt = zahl) => `<ul class="bill">${l.filter(Boolean).map(p => {
  const kids = (p.kids || []).filter(Boolean), go = p.a || kids.length, on = !p.a && !!kids.length && isOpen(p.k), tag = go ? 'button' : 'div', act = p.a ? ` data-a="${p.a}" data-v="${esc(p.w ?? '')}"` : go ? ` data-a="auf" data-v="${p.k}" aria-expanded="${on}"` : '';
  return `<li class="bl" data-k="${p.k}"><${tag} class="bz"${act}><i>${p.z || ''}</i><span>${p.t}${p.sub ? `<small>${p.sub}</small>` : ''}</span><b class="${p.cls || ''}">${typeof p.v === 'number' ? fmt(p.v) : p.v}</b>${p.a ? ic('r') : go ? ic('dn') : ''}</${tag}>${kids.length && !p.a ? `<div class="bk" ${on ? '' : 'hidden'}><div>${kids.join('')}${p.more ? `<div class="pair">${p.more}</div>` : ''}</div></div>` : ''}</li>`;
}).join('')}</ul>`;
/* Zeile in einem Posten. p: Anteil von 0 bis 1 als Fläche hinter dem Namen, off: kommt erst noch. */
const kid = ({ t, sub, v, a, w = '', m, p, off, fmt = zahl }) => `<${a ? 'button' : 'div'} class="kz${off ? ' offen' : ''}"${a ? ` data-a="${a}" data-v="${esc(w)}"${m ? ` data-m="${m}"` : ''}` : ''}${p ? ` style="--p:${Math.min(1, Math.max(0, p)).toFixed(3)}"` : ''}>${p ? '<i></i>' : ''}<span>${t}${sub ? `<small>${sub}</small>` : ''}</span><b>${typeof v === 'number' ? fmt(v) : v}</b></${a ? 'button' : 'div'}>`;
/* Lange Posten zeigen erst die größten Zeilen. l: Liste mit v und fertigem html. */
const kurz = (l, k, n = 5, fmt = zahl) => l.length <= n + 1 || UI.lang?.has(k) ? l.map(x => x.html) : [...l.slice(0, n).map(x => x.html), kid({ t: `${l.length - n} weitere`, v: sumBy(l.slice(n), x => x.v), a: 'mehr', w: k, fmt })];
/* Ergebnis: links wofür, rechts der Betrag mit doppeltem Strich. sub ist fertiges HTML. */
/* Ein langer Zusatz bekommt eine eigene Zeile unter dem Doppelstrich, statt sich neben der Zahl zu stapeln. */
const weit = t => t.replace(/<[^>]+>/g, '').length > 34;
const hero = (lab, n, sub = '', neg = false) => `<div class="hero${n.length > 10 ? ' lang' : ''}"><div><p class="lab">${lab}</p>${sub && !weit(sub) ? `<p class="sub">${sub}</p>` : ''}</div><div class="w"><p class="big${neg ? ' neg' : ''}" style="--n:${n.length}">${n}</p><span class="dl" aria-hidden="true"><i></i><i></i></span></div>${sub && weit(sub) ? `<p class="sub weit">${sub}</p>` : ''}</div>`;
/* Vorzeichen eines Postens, der auch negativ sein kann. Der erste braucht kein Plus. */
const zv = (v, first) => v < 0 ? '−' : first ? '' : '+';
const say = t => t ? `<p class="say">${t}</p>` : '';
const bis = d => d.slice(5) === '12-31' ? 'bis Silvester' : `bis ${monthTo(d)}`;

/* ---- Strichliste: Tage in Folge unter dem Tagesbetrag ---- */
/* Gerechnet in einblick.js. Ein neuer Strich zeichnet sich genau einmal, danach merkt sich settings.serie die Zahl. */
function tally(T) {
  const n = serie(S, T).n; if (n < 1) { S.settings.serie = 0; return ''; }
  const old = Math.min(n, S.settings.serie || 0), from = n > 30 ? Math.floor((n - 26) / 5) * 5 : 0, show = n - from; let d = '', x = 2, w = 0;
  for (let i = 0; i < show; i++) { const g = i % 5, neu = from + i >= old ? ' class="neu"' : ''; if (g < 4) { d += `<path${neu} pathLength="1" d="M${x + g * 7} 3.500l-.8 19"/>`; w = x + g * 7 + 2; } else { d += `<path${neu} pathLength="1" d="M${x - 4} 18.500L${x + 25} 7"/>`; w = x + 26; x += 38; } }
  return `<button class="tally" data-a="serie" data-n="${n}"><svg viewBox="0 0 ${w} 26" width="${w}" aria-hidden="true">${d}</svg><span>${n === 1 ? 'Gestern unter dem Tagesbetrag geblieben' : `${n} Tage in Folge unter dem Tagesbetrag`}</span></button>`;
}

/* ---- Monat ---- */
/* Blöcke unter der Rechnung. Reihenfolge und Auswahl liegen in settings.cards, sonst gilt diese Liste. */
const CARDS = { todo: 'Zu erledigen', next: 'Steht an', last: 'Zuletzt', curve: 'Freies Geld im Verlauf', budgets: 'Budgets', goals: 'Sparziele', back: 'Bekommst du noch', konto: 'Konten', areas: 'Gehalt, Steuer, Vermögen', more: 'Auswertungen' };
const CARDSOFF = ['konto', 'areas'];
const cardsOn = () => { const c = S.settings.cards; return c ? c.filter(k => CARDS[k]) : Object.keys(CARDS).filter(k => !CARDSOFF.includes(k)); };
function vHome() {
  const T = today(), ym = ymNow(), s = summary(S, ym, T), none = !S.tx.length && !S.rec.length;
  if (none) return `${panel(`${monthHead()}${hero('Noch frei', zahl(0), 'Mit den Schritten unten rechnet die App los.')}`)}${firstSteps()}`;
  return `${panel(`${monthHead()}${monthBill(s, ym, T)}`)}${quickRow(s)}${cardsOn().map(k => CARD[k](s, ym, T)).join('')}${pages(HOMEPAGES)}<button class="link mitte" data-a="cards">Seite anpassen</button>`;
}
const firstSteps = () => sec('So fängst du an', `<ul class="list">${[['up', 'Kontoauszug einlesen', 'PDF, CSV oder Foto. Die App trägt alles ein.', 'scan', ''], ['gehalt', 'Gehalt eintragen', 'Kommt danach jeden Monat von selbst', 'new-rec', 'Gehalt|gehalt'], ['wohnen', 'Miete und Verträge anlegen', 'Werden am Fälligkeitstag eingetragen', 'tab', 'rec'], ['sparen', 'Kontostand eintragen', 'Für die Vorschau der nächsten Wochen', 'balance', ''], ['plus', 'Erste Ausgabe eintragen', 'Mit dem Knopf „Eintragen“ ganz unten', 'add', '']].map(([k, t, d, a, v]) => infoLine(k, '', t, d, a, v)).join('')}</ul>`);
/* Die übrigen Seiten eines Bereichs. */
const HOMEPAGES = [['list', 'Buchungen', 'list'], ['home', 'Kalender', 'cal'], ['rec', 'Fixkosten', 'rec'], ['gehalt', 'Gehalt', 'pay'], ['stat', 'Ganzes Jahr', 'year'], ['shopping', 'Kauf durchrechnen', '']];
const pages = l => `<section><div class="hd"><h2>Weitere Seiten</h2></div><div class="seiten">${l.map(([i, t, v]) => `<button data-a="${v ? 'tab' : 'buy'}" data-v="${v}">${ic(i)}<span>${t}</span></button>`).join('')}</div></section>`;
/* Sobald heute etwas ausgegeben ist, zählt der Rest von heute. Vorher steht dort der Tagesbetrag. */
function dayText(T) {
  const d = dayLeft(S, T); if (!d || d.spent <= 0) return ''; const morgen = d.next === null ? '' : ` Ab morgen sind es <b>${eur0(d.next)}</b> am Tag.`;
  return (d.left >= 100 ? `Heute bleiben <b>${eur0(d.left)}</b> von ${eur0(d.ration)}.` : d.left > -100 ? 'Für heute ist der Tagesbetrag genau aufgebraucht.' : `Heute waren es <b>${eur0(-d.left)}</b> mehr als die ${eur0(d.ration)} am Tag.`) + morgen;
}
/* Eingenommen, minus Fixkosten, minus Ausgegeben, minus Gespart, minus Reserve, gleich Noch frei. */
function monthBill(s, ym, T) {
  const inc = s.income + s.incomeOpen, sv = s.saved + s.savedOpen, fix = s.fix + s.fixOpen, over = s.free < 0, save = t => t.cat === 'sparen', isInc = t => INCOME.includes(t.cat), big = l => l.sort((a, b) => b.v - a.v);
  /* Gebuchte Zeilen und solche, die erst noch kommen. sign: Ausgaben stehen im Posten ohne Minus, weil es schon davor steht. */
  const rows = (f, sign) => [...s.tx.filter(f).map(t => ({ v: sign * t.amount, html: kid({ t: esc(t.note || CATS[t.cat]), v: sign * t.amount, a: 'edit-tx', w: t.id }) })), ...s.open.filter(o => f({ ...o.r, rid: 1 })).map(({ date, r }) => ({ v: sign * r.amount, html: kid({ t: `${esc(r.name)}, am ${dShort(date)}`, v: sign * r.amount, a: 'edit-rec', w: r.id, off: 1 }) }))];
  const cats = {}; for (const t of s.tx) if (!t.rid && !isInc(t) && !save(t)) cats[t.cat] = (cats[t.cat] || 0) - t.amount;
  const cl = Object.entries(cats).map(([c, v]) => ({ v, html: kid({ t: esc(CATS[c]), v, a: 'catsheet', w: c, m: ym, p: s.spent > 0 ? v / s.spent : 0 }) }));
  const p = paceOf(S, ym, T), c = monthCurve(S, ym, T), per = s.current && s.free > 0 ? Math.floor(s.free / s.daysLeft / 100) * 100 : 0, link = (t, a, v) => `<button class="link" data-a="${a}" data-v="${v}">${t}</button>`;
  const sub = !inc && s.daysLeft ? 'Für diesen Monat fehlt noch ein Einkommen.' : over ? s.daysLeft ? 'Es ist mehr verplant, als reinkommt.' : 'Es hat mehr gekostet, als reinkam.' : s.current ? s.daysLeft === 1 ? 'für den letzten Tag' : `${eur0(per)} am Tag ${bis(s.to)}` : s.daysLeft ? 'wenn alles so kommt wie geplant' : '';
  /* Erst ab ein paar Ausgaben sagt der Vergleich etwas aus. */
  const plan = s.tx.filter(isFree).length < 5 ? '' : Math.abs(p.ahead) < Math.max(500, p.pot * .02) ? 'Du liegst genau im Plan.' : p.ahead > 0 ? `Bisher hast du <b>${eur0(p.ahead)}</b> weniger ausgegeben als eingeplant.` : 'Du gibst schneller aus, als der Monat vergeht.';
  const text = s.current ? over || !inc ? '' : dayText(T) || plan : c.diff !== null && !s.daysLeft ? `Ohne Fixkosten hast du ${Math.abs(c.diff) < 500 ? 'so viel ausgegeben wie sonst' : `<b>${eur0(Math.abs(c.diff))} ${c.diff > 0 ? 'mehr' : 'weniger'}</b> ausgegeben als sonst`}.` : '';
  return bill([
    { k: 'in', t: 'Eingenommen', v: inc, sub: s.incomeOpen ? `${eur0(s.incomeOpen)} kommen noch` : '', kids: kurz(rows(isInc, 1), 'in'), more: link('Gehalt', 'tab', 'pay') },
    { k: 'fix', z: '−', t: 'Fixkosten', v: fix, sub: s.fixOpen ? `${eur0(s.fixOpen)} gehen noch ab` : '', kids: kurz(big(rows(t => t.rid && !isInc(t) && !save(t), -1)), 'fix', 8), more: link('Alle Fixkosten', 'tab', 'rec') },
    { k: 'spent', z: '−', t: 'Ausgegeben', v: s.spent, kids: kurz(big(cl), 'spent', 4), more: link('Alle Buchungen', 'drill', '') },
    sv || S.goals.length ? { k: 'saved', z: '−', t: 'Gespart', v: sv, kids: kurz(rows(save, -1), 'saved'), more: S.goals.length ? link('Alle Ziele', 'tab', 'goals') : '' } : null,
    s.reserve ? { k: 'res', z: '−', t: 'Reserve', sub: 'bleibt immer liegen', v: s.reserve, a: 'reserve' } : null
  ]) + hero(over ? s.daysLeft ? 'Zu viel verplant' : 'Im Minus' : s.current ? 'Noch frei' : s.daysLeft ? 'Voraussichtlich frei' : 'Übrig', zahl(s.free), sub, over) + say(text) + (s.current && !over ? tally(T) : '');
}
/* Kurve: Wie viel vom freien Geld ist noch da? Gestrichelt: wenn es sich gleichmäßig verteilt.
   Ändert sich etwas, läuft die alte Kurve in die neue. Beim ersten Öffnen zeichnet sie sich einmal von links. */
const burnBlock = (s, ym, T) => { const p = paceOf(S, ym, T); return p.pot > 0 && s.from <= T && s.tx.some(isFree) ? sec(CARDS.curve, `<svg class="hc" id="burn" role="img" aria-label="Freies Geld im Verlauf des Monats, von ${eur0(p.pot)} auf ${eur0(s.free)}"></svg><p class="sub">Gestrichelt: wenn es sich gleichmäßig verteilt.</p>`) : ''; };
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
  next: (s, ym, T) => { const up = s.open.filter(o => s.current ? o.date >= T : true), soon = up.length || !s.current ? up : upcoming(S, addDays(s.to, 1), addDays(s.to, 10)); return soon.length ? sec(CARDS.next, `<ul class="list">${soon.slice(0, 4).map(({ date, r }) => rowNext(date, r)).join('')}</ul>`, '<button class="link" data-a="tab" data-v="cal">Kalender</button>') : ''; },
  last: s => { const l = [...s.tx].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.c - a.c); return l.length ? sec(CARDS.last, `<ul class="list">${l.slice(0, 4).map(t => rowTx(t, true)).join('')}</ul>`, `<button class="link" data-a="drill" data-v="">Alle ${s.tx.length}</button>`) : ''; },
  curve: (s, ym, T) => burnBlock(s, ym, T),
  budgets: s => budgetBlock(s),
  goals: s => s.current ? goalBlock() : '',
  back: s => s.current ? claimBlock() : '',
  konto: s => { if (!s.current) return ''; const b = balanceNow(S, today()), l = accountsOf(S); return sec(CARDS.konto, `<ul class="sum">${sumRow('Girokonto', b === null ? 'eintragen' : eur(b), { a: 'balance' })}${l.map(a => sumRow(esc(a.name), eur(accBal(a.id)), { a: 'asset', v: a.id })).join('')}</ul>`, l.length ? '<button class="link" data-a="move">Umbuchen</button>' : ''); },
  areas: s => { if (!s.current) return ''; const y = taxNow(), r = taxYear(S, y), p = payRec(S), w = total(wealthAt(S, today())); return sec(CARDS.areas, `<ul class="list">${infoRow('gehalt', '', 'Gehalt', p ? 'netto im Monat' : 'noch nicht eingetragen', p ? eur0(p.amount) : '', 'tab', 'pay')}${infoRow('tax', '', `Steuer ${y}`, 'Erstattung, geschätzt', r.refund != null ? eur0(r.refund) : '', 'tab', 'tax')}${infoRow('wealth', '', 'Vermögen', 'alles zusammen', eur0(w), 'tab', 'wealth')}</ul>`); },
  more: (s, ym, T) => { const p = period(ym, startOf(S)), sh = shops(S, p.from, p.to)[0], f = s.current && forecast(S, T), prev = shiftMonth(ym, -1), rep = s.current ? prev : ym, has = summary(S, rep, T).tx.length; return sec(CARDS.more, `<ul class="list">${infoLine('stat', '', 'Ausgaben im Vergleich', 'Tag für Tag gegen die Monate davor', 'm-curve')}${infoLine('flow', '', 'Geldfluss', 'Woher es kam und wohin es ging', 'm-flow')}${sh ? infoLine('shopping', '', 'Geschäfte', `Am meisten bei ${esc(sh.name)}, ${eur0(sh.sum)}`, 'm-shops') : ''}${s.current ? infoLine('trend', '', 'Kontostand', f ? `Tiefster Stand ${eur0(f.low.b)} am ${dShort(f.low.date)}` : 'Verlauf und Vorschau', 'm-bal') : ''}${infoLine('reisen', '', 'Projekte', S.sets.length ? `${S.sets.length === 1 ? 'eins' : S.sets.length} angelegt` : 'Urlaub oder Umzug zusammenfassen', 'm-sets')}${has ? infoLine('home', '', `Abschluss ${monthOf(rep)}`, 'Was anders war als sonst', 'report', rep) : ''}${s.current && !(S.settings.imp && scanDue()) ? infoLine('up', '', 'Kontoauszug oder Gehalt einlesen', S.settings.imp ? `zuletzt am ${dShort(S.settings.imp)}` : 'PDF, CSV oder Foto, auch Gehalt und Depot', 'scan') : ''}</ul>`); }
};
const rowNext = (d, r) => `<li><button class="row" data-a="edit-rec" data-v="${r.id}">${dw(d)}<span class="m"><b>${esc(r.name)}</b></span>${signed(r.amount)}</button></li>`;
/* Kontostand: bis zu zwölf Monate zurück, sechs Wochen voraus. */
function balBlock() {
  const T = today(), f = forecast(S, T), back = balanceLine(S, T); if (!f) return '<p class="sub">Trag einmal deinen Kontostand ein, dann siehst du hier Verlauf und Vorschau.</p><button class="btn" data-a="balance">Kontostand eintragen</button>';
  const lo = back.length ? back.reduce((a, p) => p.v < a.v ? p : a) : null;
  return `<p class="big">${eur(f.pts[0].b)}</p><p class="sub">heute auf dem Girokonto</p><p class="gap" id="lineTxt">In den nächsten sechs Wochen am wenigsten: ${eur(f.low.b)} am ${dShort(f.low.date)}</p><svg class="line" id="line" role="img" aria-label="Kontostand bisher und Vorschau, tiefster Stand ${eur(f.low.b)} am ${dLong(f.low.date)}"></svg>${back.length ? '<div class="key"><span><u></u>Bisher</span><span><u class="dash"></u>Vorschau</span></div>' : ''}<p class="sub">Die Vorschau rechnet mit deinen Fixkosten, ohne spontane Ausgaben. Zieh mit dem Finger über die Linie, um einzelne Tage zu sehen.${lo ? ` Tiefster Stand bisher: ${eur0(lo.v)} am ${dLong(lo.d)}.` : ''}</p><button class="btn sec" data-a="balance">Kontostand abgleichen</button>`;
}
/* Blätter hinter „Auswertungen“ */
const mSheet = (t, html) => { sheet(t, html); drawAll(); };

/* ---- Eine Kategorie: dieser Monat, der Verlauf, das Budget, die Buchungen ---- */
function catSheet(k, ym) {
  const T = today(), s = summary(S, ym, T), v = s.cats[k] || 0, ms = Array.from({ length: 12 }, (_, i) => shiftMonth(ym, i - 11)).map(m => ({ m, v: Math.max(0, summary(S, m, T).cats[k] || 0) })), first = ms.findIndex(x => x.v), l = ms.slice(Math.min(first < 0 ? 11 : first, 6)), max = Math.max(...l.map(x => x.v), 1), av = averages(S, ym, T), a = av.cats[k] || 0, b = budgetsOf(S, ym, T).find(b => b.c === k), tx = s.tx.filter(t => t.cat === k).sort((a, b) => a.date < b.date ? 1 : -1);
  const own = sumBy(tx.filter(t => t.rid), t => -t.amount);
  F = { cat: k, m: ym }; sheet(esc(CATS[k]), `<p class="sub">${mName(ym)}</p><p class="big">${eur(v)}</p>${own > 0 && own < v ? `<p class="sub">Darin stecken ${eur(own)} Fixkosten.</p>` : ''}${av.n ? `<p class="sub">${a < 500 ? 'Sonst gibst du dafür selten etwas aus.' : `Sonst etwa ${eur0(a)} im ganzen Monat.`}</p>` : ''}
  ${l.length > 1 ? `<div class="cols one">${l.map(x => `<button data-a="catsheet" data-v="${k}" data-m="${x.m}" aria-pressed="${x.m === ym}" aria-label="${mName(x.m)}: ${eur(x.v)}"><span class="p"><i style="height:${(x.v / max * 100).toFixed(1)}%"></i></span><span>${l.length > 8 ? monthOf(x.m)[0] : df({ month: 'short' })(x.m + '-15').replace('.', '')}</span></button>`).join('')}</div>` : ''}
  ${b ? `<section><div class="hd"><h3>Budget</h3><button class="link" data-a="budgets">Ändern</button></div><p>${b.left < 0 ? `<b class="neg">${eur0(-b.left)} drüber</b>` : `<b>${eur0(b.left)} übrig</b>`} von ${eur0(b.total)}</p></section>` : `<button class="btn sec" data-a="budgets">Budget festlegen</button>`}
  ${tx.length ? `<section><h3>Buchungen</h3><ul class="list">${tx.slice(0, 60).map(t => rowTx(t, true)).join('')}</ul></section>` : ''}`);
}

/* ---- Jahr ---- */
function vYear() {
  const T = today(), y = UI.y ||= +T.slice(0, 4), r = yearReport(S, y, T), f = r.f, now = y === +T.slice(0, 4), done = r.months.filter(m => (m.in || m.out) && m.ym < T.slice(0, 7)), left = f.total - f.out - f.save, max = Math.max(...r.months.flatMap(m => [m.in, m.out]), 1), all = sumBy(r.cats, c => c[1]), old = Math.min(y, ...S.tx.map(t => +t.date.slice(0, 4)));
  const inc = {}, sav = {}, name = t => t.note || CATS[t.cat]; for (const t of S.tx) if (t.date.slice(0, 4) === String(y) && t.date <= T) { if (INCOME.includes(t.cat)) inc[name(t)] = (inc[name(t)] || 0) + t.amount; else if (t.cat === 'sparen') sav[name(t)] = (sav[name(t)] || 0) - t.amount; }
  const lines = (o, k) => kurz(Object.entries(o).sort((a, b) => b[1] - a[1]).map(([t, v]) => ({ v, html: kid({ t: esc(t), v }) })), k), at = now ? cur() : `${y}-12`;
  const sub = `${done.length > 1 ? `im Schnitt ${eur0(sumBy(done, m => m.out) / done.length)} im Monat ausgegeben` : 'Ab dem zweiten vollen Monat steht hier der Schnitt.'}`;
  return `${panel(`${pageHead(String(y), steps('year-go', 'Jahr', y <= old, now))}${bill([
    { k: 'in', t: 'Eingenommen', v: f.total, kids: lines(inc, 'yin') },
    { k: 'out', z: '−', t: 'Ausgegeben', v: f.out, kids: kurz(r.cats.map(([c, v]) => ({ v, html: kid({ t: esc(CATS[c]), v, a: 'catsheet', w: c, m: at, p: all > 0 ? v / all : 0 }) })), 'yout', 7) },
    { k: 'save', z: '−', t: 'Gespart', v: f.save, kids: lines(sav, 'ysave') }
  ])}${hero(left < 0 ? 'Aus Erspartem' : now ? 'Bisher übrig' : 'Übrig', zahl(left), sub, left < 0)}`)}
  ${sec('Eingenommen und ausgegeben', `<div class="cols">${r.months.map(m => `<button data-a="year-month" data-v="${m.ym}" aria-label="${mName(m.ym)}: eingenommen ${eur0(m.in)}, ausgegeben ${eur0(m.out)}"><span class="p"><i class="b" style="height:${(m.in / max * 100).toFixed(1)}%"></i><i style="height:${Math.max(0, m.out / max * 100).toFixed(1)}%"></i></span><span>${df({ month: 'short' })(m.ym + '-15').replace('.', '').slice(0, 3)}</span></button>`).join('')}</div><div class="key"><span><i class="b"></i>Eingenommen</span><span><i></i>Ausgegeben</span></div>`)}
  ${sec('Monat für Monat', r.months.some(m => m.in || m.out) ? `<table class="tbl"><thead><tr><th>Monat</th><th>Rein</th><th>Raus</th><th>Bleibt</th></tr></thead><tbody>${r.months.filter(m => m.in || m.out).map(m => `<tr><td><button data-a="year-month" data-v="${m.ym}">${monthOf(m.ym)}</button></td><td>${zahl0(m.in)}</td><td>${zahl0(m.out)}</td><td class="${m.in < m.out ? 'neg' : ''}">${zahl0(m.in - m.out)}</td></tr>`).join('')}</tbody><tfoot><tr><td>${y}</td><td>${zahl0(f.total)}</td><td>${zahl0(f.out)}</td><td class="${f.total < f.out ? 'neg' : ''}">${zahl0(f.total - f.out)}</td></tr></tfoot></table><p class="sub">Gespartes zählt hier als geblieben.</p>` : '<p class="sub">Für dieses Jahr ist noch nichts eingetragen.</p>')}
  ${setBlock()}${r.n ? sec('', `<ul class="list">${infoLine('home', '', `Abschluss ${y}`, 'Orte, Ausreißer und das große Ganze', 'year', y)}${infoLine('tax', '', `Steuererklärung ${y}`, 'Was schon zusammengekommen ist', 'year-tax', y)}${infoLine('down', '', 'Als Excel-Datei speichern', 'Buchungen, Monate, Fixkosten, Depot', 'xlsx')}</ul>`) : ''}`;
}

/* ---- Seite anpassen ---- */
function cardsSheet() {
  const on = UI.cards ||= cardsOn(), off = Object.keys(CARDS).filter(k => !on.includes(k));
  F = { cards: 1 }; const row = (k, i) => `<li class="imp karte"><input type="checkbox" class="on" data-card="${k}" ${i >= 0 ? 'checked' : ''} aria-label="${CARDS[k]} zeigen"><div class="m"><b>${CARDS[k]}</b></div>${i > 0 ? `<button class="ib" data-a="card-up" data-v="${k}" aria-label="${CARDS[k]} nach oben">${ic('upp')}</button>` : ''}</li>`;
  const y = D().open ? D().scrollTop : 0; sheet('Seite anpassen', `<p class="sub">Wähl aus, was unter der Rechnung steht und in welcher Reihenfolge.</p><ul class="list gap">${on.map(row).join('')}${off.map(k => row(k, -1)).join('')}</ul><button class="btn" data-a="cards-save">Fertig</button><button class="btn sec" data-a="cards-reset">Zurück auf Anfang</button>`); D().scrollTop = y;
}
const reserveSheet = () => sheet('Reserve', `<form id="resF" class="f"><p class="sub">Dieser Betrag soll immer auf dem Konto bleiben. Er zählt nicht als frei.</p>${moneyIn('res', 'Reserve in €', S.settings.reserve, '0')}${ERR}<button class="btn">Speichern</button></form>`);
/* Ein Posten klappt an seinem Platz auf. Die Zeilen darin rücken nacheinander nach. */
function unfold(k, b) {
  const box = b.nextElementSibling, on = box.hidden, key = `${UI.tab}|${k}`; UI.open[on ? 'add' : 'delete'](key); b.setAttribute('aria-expanded', on);
  for (const a of box.getAnimations()) a.cancel(); box.hidden = false; const h = `${box.offsetHeight}px`, a = MO.run(box, on ? [{ height: '0px' }, { height: h }] : [{ height: h }, { height: '0px' }], on ? 360 : 220, on ? { easing: MO.soft } : {});
  if (!on) { if (a) a.onfinish = () => { box.hidden = true; }; else box.hidden = true; return; }
  $$('.kz,.pair', box).slice(0, 14).forEach((e, i) => { MO.run(e, [{ opacity: 0, transform: 'translateY(-9px)' }, { opacity: 1, transform: 'none' }], 300, { delay: 24 * i }); MO.run($('i', e), [{ transform: 'scaleX(0)' }, { transform: 'none' }], 520, { delay: 60 + 34 * i, easing: MO.soft }); });
}
const tallySheet = n => sheet('Strichliste', `<p>Ein Strich steht für einen Tag, an dem du nicht mehr ausgegeben hast, als für diesen Tag da war. Fixkosten zählen nicht mit.</p><p class="gap">Gerade sind es <b>${nDays(+n)}</b> in Folge.</p><p class="sub gap">Ein Tag zählt, wenn du etwas eingetragen oder im Kurz-Check bestätigt hast, dass nichts war. Liegt ein Tag darüber, beginnt die Liste neu.</p>`);
const A_START = {
  auf: unfold, mehr: v => { (UI.lang ||= new Set()).add(v); render(); }, serie: (v, b) => tallySheet(b.dataset.n),
  allhints: () => { UI.all = 1; render(); }, allcats: () => { UI.allcats = 1; render(); },
  catsheet: (v, b) => catSheet(v, b.dataset.m || ymNow()),
  'm-curve': () => mSheet('Ausgaben im Vergleich', curveBlock(ymNow()) || '<p class="empty">In diesem Monat gibt es noch keine Ausgaben.</p>'),
  'm-flow': () => mSheet('Geldfluss', flowBlock(ymNow()) || '<p class="empty">In diesem Monat gibt es noch keine Buchungen.</p>'),
  'm-shops': () => mSheet('Geschäfte', shopBlock(ymNow())), 'm-bal': () => mSheet('Kontostand', balBlock()), 'm-sets': () => mSheet('Projekte', setBlock(true)),
  'year-go': v => { UI.y += +v; render(); }, 'year-month': v => goTo('home', { ym: periodOf(`${v}-15`, startOf(S)) }),
  cards: () => { UI.cards = null; cardsSheet(); }, 'card-up': v => { const l = UI.cards, i = l.indexOf(v); [l[i - 1], l[i]] = [l[i], l[i - 1]]; cardsSheet(); },
  'cards-save': () => { const l = UI.cards; UI.cards = null; close(); change('Seite angepasst', () => { S.settings.cards = l; }); }, 'cards-reset': () => { UI.cards = null; close(); change('Seite zurückgesetzt', () => { S.settings.cards = null; }); },
  reserve: reserveSheet
};
const SUB_START = { resF: f => { const v = readAmt(f.res.value); if (Number.isNaN(v)) return showErr(f, 'Gib einen Betrag ein, zum Beispiel 300.'); close(); change('Reserve gespeichert', () => { S.settings.reserve = v || 0; }); } };
