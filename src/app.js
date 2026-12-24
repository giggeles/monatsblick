/* Oberfläche. Alle Daten liegen nur in localStorage dieses Geräts, mit Sperre verschlüsselt (siehe schutz.js). */
const KEY = 'monatsblick.v1', PREVIEW = document.documentElement.hasAttribute('data-preview');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }), nf0 = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
/* HIDE: Beträge sind verborgen. Dann steht überall dieselbe Maske, damit auch die Länge nichts verrät. shy ist plain für Platzhalter. */
let HIDE = false; const MASK = '•••\u00a0€';
const eur = c => HIDE ? MASK : nf.format((c || 0) / 100).replace('-', '−'), eur0 = c => HIDE ? MASK : nf0.format(Math.round((c || 0) / 100) || 0).replace('-', '−');
const plain = c => (Math.abs(c) / 100).toFixed(2).replace('.', ','), shy = c => HIDE ? '•••' : plain(c).replace(/,00$/, '');
const df = o => d => toDate(d).toLocaleDateString('de-DE', o);
const dShort = d => df({ day: 'numeric', month: 'short' })(d).replace(' ', '\u00a0'), dLong = df({ day: 'numeric', month: 'long', year: 'numeric' }), dDay = df({ weekday: 'long', day: 'numeric', month: 'long' });
const mName = ym => { const s = df({ month: 'long' })(ym + '-15'); return ym.slice(0, 4) === today().slice(0, 4) ? s : `${s} ${ym.slice(0, 4)}`; };
const today = () => iso(new Date());
const P = {
  wohnen: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', lebensmittel: 'M4 9h16l-2 11H6zM8 9l3-5M16 9l-3-5', essen: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 8h3zM17 11v10', mobil: 'M5 11l2-5h10l2 5M4 11h16v6H4zM7 17v2M17 17v2M7.5 14h.01M16.5 14h.01',
  shopping: 'M5 8h14l1 13H4zM9 11V7a3 3 0 0 1 6 0v4', freizeit: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10', gesund: 'M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z', abos: 'M4 5h16v11H4zM9 20h6M11 8.5l3 2-3 2z',
  vers: 'M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z', netz: 'M8 3h8v18H8zM11 18h2', bildung: 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14', reisen: 'M5 8h14v12H5zM9 8V5h6v3M9 12v4M15 12v4',
  sonst: 'M6 12h.01M12 12h.01M18 12h.01', sparen: 'M12 3v11M8 10l4 4 4-4M4 16v4h16v-4', gehalt: 'M3 7h18v11H3zM12 10a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M6 12.500h.01M18 12.500h.01', einnahme: 'M12 21V10M8 14l4-4 4 4M4 8V4h16v4',
  tax: 'M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6', wealth: 'M4 10h16v10H4zM4 10l2-5h12l2 5M10 13.500h4', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7', check: 'M5 12l5 5 9-10', cube: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
  work: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M17 14c2 .5 4 2.500 4 6',
  move: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2', home: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', rec: 'M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5', stat: 'M5 20V11M12 20V4M19 20v-6', plus: 'M12 5v14M5 12h14',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', eyeoff: 'M4 9.500c2 3 4.700 4.500 8 4.500s6-1.500 8-4.500M12 14v3.500M7 13l-1.500 3M17 13l1.500 3',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', l: 'M15 5l-7 7 7 7', r: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18'
};
/* Vier Töne statt einer Farbe je Kategorie. Das Symbol unterscheidet innerhalb der Familie. Rot ist Warnungen vorbehalten. */
const FAM = { oliv: '#55692f', kupfer: '#b9683e', stahl: '#2f6496', stein: '#6d7263', messing: '#a87e2e', rot: '#b5301f' };
const COL = Object.fromEntries(Object.entries({ oliv: ['wohnen', 'gesund'], stein: ['abos', 'netz', 'vers', 'sonst'], kupfer: ['lebensmittel', 'essen', 'shopping'], stahl: ['mobil', 'reisen', 'freizeit', 'bildung'], messing: ['gehalt', 'einnahme', 'sparen'] }).flatMap(([f, l]) => l.map(c => [c, FAM[f]])));
const tile = (k, f) => `<span class="tile" style="--c:${f ? FAM[f] : COL[k]}">${ic(k)}</span>`;
/* Dunkler Teil oben. hero: eine Zahl, darunter Erklärung und Skala. */
const panel = html => `<div class="panel">${html}</div>`;
const hero = (lab, num, rest = '', scale = '', neg) => `<div class="hero"><p class="lab">${lab}</p><p class="big ${neg ? 'neg' : ''}" style="--n:${num.length}">${num}</p>${rest}${scale}</div>`;
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;

LOCKED = !PREVIEW && !!lockMeta();
let S = load(), UI = { tab: 'home', ym: null, q: '', cat: '', stat: null }, undo = null, toastT;
function load() { let raw = null; try { raw = LOCKED ? null : localStorage.getItem(KEY); } catch {} return readState(raw); }
/* Unlesbare Daten werden beiseitegelegt, nie überschrieben. keep ist die Fassung, die dafür aufgehoben wird. */
function readState(raw, keep = raw) {
  try { if (raw) return checkBackup(JSON.parse(raw)); } catch { try { localStorage.setItem(KEY + '.defekt', keep); } catch {} }
  return PREVIEW ? demoState(iso(new Date())) : freshState();
}
function store(text) {
  try { localStorage.setItem(KEY, text); return true; }
  catch { if (!PREVIEW) toast('Speichern hat nicht geklappt. Prüfe den freien Speicher auf dem Handy.'); return false; }
}
function save() {
  if (LOCKED) return false;
  S.settings.still = HIDE;
  if (DEK) { NEXT = JSON.stringify(S); WRITING ||= flush(); return true; }
  if (!PREVIEW && lockMeta()) { location.reload(); return false; }
  return store(JSON.stringify(S));
}
function change(msg, fn) {
  const before = JSON.stringify(S);
  fn(); S.settings.changes++;
  postDue(S, today());
  undo = before;
  if (save() || PREVIEW) toast(msg, true);
  render();
}
function toast(msg, canUndo) {
  const t = $('#toast'); clearTimeout(toastT);
  t.innerHTML = `<span>${esc(msg)}</span>${canUndo ? '<button data-a="undo">Rückgängig</button>' : ''}`;
  t.hidden = false; toastT = setTimeout(() => { t.hidden = true; }, 6000);
}
const cur = () => periodOf(today(), startOf(S)), ymNow = () => UI.ym || cur();

/* ---- Ansichten ---- */
function render() {
  const root = document.documentElement; root.classList.toggle('still', HIDE); root.dataset.blatt = S.settings.dial;
  const on = !LOCKED && S.settings.onboarded; $('nav').hidden = !on;
  $('main').innerHTML = on ? { home: vHome, list: vList, cal: vCal, rec: vRec, stat: vStat, wealth: vWealth, tax: vTax }[UI.tab]() : LOCKED ? vLock() : vHello();
  /* Alles unter dem dunklen Teil bekommt eine eigene Spalte, sobald der Platz reicht (siehe app.css). */
  document.documentElement.classList.toggle('app', on); $('main').dataset.tab = on ? UI.tab : '';
  if (on) { const p = $('main>.panel'), r = document.createElement('div'); r.className = 'rest'; while (p.nextSibling) r.append(p.nextSibling); $('main').append(r); }
  const top = { stat: 'home', rec: 'list', cal: 'list' }[UI.tab] || UI.tab;
  $$('nav [data-tab]').forEach(b => b.dataset.tab === top ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (on) drawAll(); if (on && UI.tab === 'home') sweep();
}
const demoBar = () => S.settings.demo ? `<div class="demo"><span>Erfundene Beispieldaten</span><button class="link" data-a="clear-demo">Selbst starten</button></div>` : '';
const monthHead = () => { const p = period(ymNow(), startOf(S));
  return `${demoBar()}<header class="top"><div class="mon"><button class="ib" data-a="month" data-v="-1" aria-label="Monat zurück">${ic('l')}</button><div><h1>${mName(ymNow())}</h1></div><button class="ib" data-a="month" data-v="1" aria-label="Monat vor">${ic('r')}</button></div>${headBtns()}</header>${p.from.slice(8) !== '01' || p.to !== onDay(p.to.slice(0, 7), 31) ? `<p class="sub">${dShort(p.from)} bis ${dShort(p.to)}</p>` : ''}`; };
const pageHead = t => `${demoBar()}<header class="top"><h1>${t}</h1>${headBtns()}</header>`;

/* Zwei Ansichten teilen sich je einen Bereich unten. */
const switcher = l => `<div class="seg two-up">${l.map(([k, t]) => `<button data-a="tab" data-v="${k}" aria-pressed="${UI.tab === k}">${t}</button>`).join('')}</div>`;
const MONTHSEG = () => switcher([['home', 'Übersicht'], ['stat', 'Auswertung']]), LISTSEG = () => switcher([['list', 'Buchungen'], ['cal', 'Kalender'], ['rec', 'Verträge']]);
function vHome() {
  const T = today(), s = summary(S, ymNow(), T), inc = s.income + s.incomeOpen, sv = s.saved + s.savedOpen, none = !S.tx.length && !S.rec.length;
  const parts = [['fix', s.fix], ['open', s.fixOpen], ['spent', s.spent], ['saved', sv], ['free', s.free]].filter(p => p[1] > 0);
  const leg = [['fix', 'Fixkosten bezahlt', s.fix, 'fix'], ['open', 'Fixkosten kommen noch', s.fixOpen, 'rec'], ['spent', 'Sonst ausgegeben', s.spent, 'spent'], ['saved', 'Gespart', sv, 'saved']].filter(l => l[2]);
  const up = s.open.filter(o => s.current ? o.date >= T : true).slice(0, 4), hs = s.current ? homeHints() : [], intro = s.current && !none ? dialIntro() : '';
  return `${panel(monthHead() + MONTHSEG() + homeDial(none))}
  ${s.current && !none ? todoRows() : ''}
  ${none ? `<section><ul class="list">${[['gehalt', 'Gehalt eintragen', 'Kommt danach jeden Monat von selbst', 'new-rec', 'Gehalt|gehalt'], ['wohnen', 'Miete und Verträge anlegen', 'Werden am Fälligkeitstag eingetragen', 'tab', 'rec'], ['sparen', 'Kontostand eintragen', 'Für die Vorschau der nächsten Wochen', 'balance', ''], ['lebensmittel', 'Erste Ausgabe eintragen', 'Zum Beispiel „12,50 Rewe gestern“', 'add', '']].map(([k, t, d, a, v]) => `<li><button class="row" data-a="${a}" data-v="${v}">${tile(k)}<span class="m"><b>${t}</b><small>${d}</small></span>${ic('r')}</button></li>`).join('')}</ul></section>` : !inc && s.current ? `<button class="btn" data-a="new-rec" data-v="Gehalt|gehalt">Gehalt eintragen</button>` : ''}
  ${parts.length ? `<section><div class="hd"><h2>Wohin das Geld geht</h2></div><div class="band" aria-hidden="true">${parts.map(([k, v]) => `<i class="s-${k}" style="flex:${v} 1 0"></i>`).join('')}</div><span class="strich" aria-hidden="true"></span>
  <ul class="leg"><li><button data-a="drill" data-v="income"><span>Einnahmen${s.incomeOpen ? ` (${eur0(s.incomeOpen)} kommen noch)` : ''}</span><b>${eur(inc)}</b></button></li>${leg.map(([c, t, v, g]) => `<li><button data-a="drill" data-v="${g}"><i class="s-${c}"></i><span>${t}</span><b>${eur(v)}</b></button></li>`).join('')}<li><button data-a="tab" data-v="cal"><i class="s-free"></i><span>${s.free < 0 ? 'Zu viel verplant' : s.current ? 'Noch frei' : 'Übrig'}</span><b class="${s.free < 0 ? 'neg' : ''}">${eur(Math.abs(s.free))}</b></button></li></ul></section>` : ''}
  ${hs.length || intro ? `<section><div class="hd"><h2>Hinweise</h2></div>${intro}${hs.slice(0, 3).join('')}</section>` : ''}
  ${up.length ? `<section><div class="hd"><h2>Kommt noch</h2><button class="link" data-a="tab" data-v="cal">Kalender</button></div><ul class="list">${up.map(({ date, r }) => `<li><button class="row" data-a="edit-rec" data-v="${r.id}">${dw(date)}<span class="m"><b>${esc(r.name)}</b><small>${CATS[r.cat]}</small></span>${signed(r.amount)}</button></li>`).join('')}</ul></section>` : ''}
  ${s.current ? claimBlock() : ''}${none ? '' : budgetBlock(s)}${none ? '' : goalBlock()}`;
}
function homeHints() {
  const h = (id, t, txt, btns) => `<div class="hint"><div class="m">${t}<p>${txt}</p></div><div class="acts">${btns}<button class="link" data-a="dismiss" data-v="${esc(id)}">${btns ? 'Ausblenden' : 'Verstanden'}</button></div></div>`;
  const l = hints(S, today()).map(x => {
    if (x.type === 'minus') return h(x.id, tile('gehalt', 'rot'), `Am <b>${dShort(x.date)}</b> rutscht dein Konto voraussichtlich auf <b>${eur(x.b)}</b>.`, '');
    if (x.type === 'frist') return h(x.id, tile('home', 'rot'), `<b>${esc(x.r.name)}</b> kannst du nur noch bis <b>${dShort(x.date)}</b> kündigen.`, `<button class="do" data-a="cancel" data-v="${x.r.id}">Kündigung schreiben</button>`);
    if (x.type === 'abo') return h(x.id, tile('rec', 'messing'), `<b>${esc(x.d.name)}</b> kommt ${FREQ[x.d.freq]} mit ${eur(Math.abs(x.d.amount))}. Künftig automatisch eintragen?`, `<button class="do" data-a="take-abo" data-v="${esc(x.d.key)}">Ja, automatisch</button>`);
    if (x.type === 'over') return h(x.id, tile('stat', 'rot'), `Budget für <b>${CATS[x.cat]}</b> um <b>${eur(x.by)}</b> überschritten.`, Object.keys(S.budgets).length > 1 ? '<button class="do" data-a="shift">Umschichten</button>' : '');
    return h(x.id, tile('stat', 'rot'), `Bei <b>${CATS[x.cat]}</b> landest du bis Monatsende bei etwa <b>${eur0(x.proj)}</b>. Dein Budget ist ${eur0(x.budget)}.`, '');
  });
  l.push(...bonusHints(h));
  for (const x of taxHints()) l.push(h(x.id, tile(x.k, 'messing'), x.t, `<button class="do" data-a="${x.a}">${x.b}</button>`));
  const pay = payRec(S); if (pay && S.settings.payday === null && typeof startOf(S) === 'number') l.push(h('zahltag', tile('gehalt', 'messing'), `Dein Gehalt kommt am ${pay.day}. Soll dein Monat dann beginnen? „Noch frei“ reicht so genau bis zum nächsten Gehalt.`, '<button class="do" data-a="payday">Ja, umstellen</button>'));
  const st = S.settings, old = staleAssets(S, today()), oid = 'werte:' + today().slice(0, 7);
  if (old.length && !S.dismissed[oid]) l.push(h(oid, tile('wealth', 'messing'), `${old.length === 1 ? `Der Wert von <b>${esc(old[0].name)}</b> ist` : `<b>${old.length} Werte</b> in deinem Vermögen sind`} älter als einen Monat.`, '<button class="do" data-a="asset-all">Aktualisieren</button>'));
  if (!st.demo && !PREVIEW && st.changes >= 15 && (!st.lastBackup || daysBetween(st.lastBackup, today()) >= 14)) l.unshift(`<div class="hint"><div class="m">${tile('sparen', 'messing')}<p>Deine Daten liegen nur auf diesem Gerät. Sichere sie jetzt einmal.</p></div><div class="acts"><button class="do" data-a="export">Sicherung speichern</button></div></div>`);
  if (!st.demo && !PREVIEW && !DEK && !S.dismissed.sperre) l.push(h('sperre', tile('lock', 'oliv'), 'Schütze deine Zahlen mit einem Code. Dann sind sie auf diesem Gerät verschlüsselt.', '<button class="do" data-a="lock-set">Code festlegen</button>'));
  return l;
}
function budgetBlock(s) {
  const l = budgetsOf(S, ymNow(), today());
  if (!l.length) return s.current ? `<section><div class="hd"><h2>Budgets</h2></div><button class="btn sec" data-a="budgets">Budgets festlegen</button></section>` : '';
  return `<section><div class="hd"><h2>Budgets</h2><div class="pair">${l.length > 1 && s.current ? '<button class="link" data-a="shift">Umschichten</button>' : ''}<button class="link" data-a="budgets">Ändern</button></div></div>${l.map(b => { const o = b.left < 0;
    return `<button class="bud" data-a="cat" data-v="${b.c}"><div class="l"><b>${CATS[b.c]}</b><span class="${o ? 'neg' : ''}">${o ? `${eur0(-b.left)} drüber` : `${eur0(b.left)} übrig`}</span></div><div class="bar"><i style="--c:${o ? 'var(--bad)' : COL[b.c]};width:${b.total ? Math.min(100, b.used / b.total * 100).toFixed(1) : 100}%"></i>${s.current ? `<u style="left:${(b.time * 100).toFixed(1)}%"></u>` : ''}</div><small class="sub">${eur0(b.used)} von ${eur0(b.total)}${b.carry ? `, ${eur0(Math.abs(b.carry))} ${b.carry > 0 ? 'mitgenommen' : 'abgezogen'}` : ''}${b.shift ? `, ${eur0(Math.abs(b.shift))} umgeschichtet` : ''}</small></button>`; }).join('')}${s.current ? '<p class="sub">Der Strich steht auf heute.</p>' : ''}</section>`;
}
function goalBlock() {
  return `<section><div class="hd"><h2>Sparziele</h2>${S.goals.length ? '<button class="link" data-a="goal">Neues Ziel</button>' : ''}</div>${S.goals.length ? S.goals.map(g => { const i = goalInfo(S, g, today());
    return `<button class="glas" data-a="goal" data-v="${g.id}">${ring(i.saved / g.target)}<span><b>${esc(g.name)}</b><span class="z">${eur0(i.saved)}</span> von ${eur0(g.target)}<br><small class="sub">${i.saved >= g.target ? 'Geschafft' : i.done ? `${eur0(i.rate)} ${FREQ[i.rec.freq]}, fertig im ${df({ month: 'long', year: 'numeric' })(i.done)}` : 'Keine feste Rate'}</small></span></button>`; }).join('') : `<p class="sub">Leg ein Ziel an. Die App bucht die Rate und sagt dir, wann du es erreichst.</p><button class="btn sec" data-a="goal">Sparziel anlegen</button>`}</section>`;
}
const signed = a => `<span class="a ${a > 0 ? 'pos' : ''}">${a > 0 && !HIDE ? '+' : ''}${eur(a)}</span>`;
const rowRec = (r, sub) => `<li><button class="row" data-a="edit-rec" data-v="${r.id}">${tile(r.cat)}<span class="m"><b>${esc(r.name)}</b><small>${sub}</small></span>${signed(r.amount)}</button></li>`;
const rowTx = t => `<li><button class="row" data-a="edit-tx" data-v="${t.id}">${tile(t.cat)}<span class="m"><b>${esc(t.note || CATS[t.cat])}</b><small>${CATS[t.cat]}${t.auto ? ', automatisch' : ''}${backNote(t)}${span(t.bonus?.from, t.bonus?.to) ? `, für ${span(t.bonus.from, t.bonus.to)}` : ''}${t.acc ? `, ${esc(accName(t.acc))}` : ''}</small></span>${signed(t.amount)}</button></li>`;

const KINDS = { fix: ['Fixkosten', t => t.rid && t.amount < 0 && t.cat !== 'sparen'], spent: ['Ohne Fixkosten', t => !t.rid && !INCOME.includes(t.cat) && t.cat !== 'sparen'], saved: ['Gespart', t => t.cat === 'sparen'], income: ['Einnahmen', t => INCOME.includes(t.cat)] };
function listHtml() {
  const q = norm(UI.q), s = summary(S, ymNow(), today()), f = KINDS[UI.cat];
  let l = q ? S.tx.filter(t => norm(`${t.note} ${CATS[t.cat]} ${t.bonus ? `${BONUS[t.bonus.k].name} ${t.bonus.memo || ''}` : ''}`).includes(q) || plain(t.amount).includes(UI.q.trim())) : s.tx;
  if (UI.cat) l = l.filter(f ? f[1] : t => t.cat === UI.cat);
  if (UI.acc !== undefined) l = l.filter(t => (t.acc || '') === UI.acc);
  const n = l.length, sum = l.reduce((a, t) => a + t.amount, 0), mv = UI.cat ? [] : S.moves.filter(m => (q ? norm(`umbuchung ${m.note} ${accName(m.from)} ${accName(m.to)}`).includes(q) || plain(m.amount).includes(UI.q.trim()) : m.date >= s.from && m.date <= s.to) && (UI.acc === undefined || [m.from || '', m.to || ''].includes(UI.acc)));
  l = [...l, ...mv].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.c - a.c);
  const cut = l.slice(0, 300), days = {};
  for (const t of cut) (days[t.date] ||= []).push(t);
  if (!l.length) return `<p class="empty">${q || UI.cat ? 'Dazu gibt es keine Buchung.' : 'In diesem Monat ist noch nichts eingetragen. Tippe unten auf das Plus.'}</p>`;
  return `<p class="sub" style="margin-top:12px">${n} ${n === 1 ? 'Buchung' : 'Buchungen'}, zusammen ${eur(sum)}${mv.length ? `, dazu ${mv.length === 1 ? 'eine Umbuchung' : `${mv.length} Umbuchungen`}` : ''}${q ? ', alle Monate' : ''}</p>` + Object.entries(days).map(([d, ts]) => `<p class="day"><span>${d === today() ? 'Heute' : d === addDays(today(), -1) ? 'Gestern' : q ? dLong(d) : dDay(d)}</span></p><ul class="list">${ts.map(t => 'to' in t ? rowMove(t) : rowTx(t)).join('')}</ul>`).join('') + (l.length > 300 ? '<p class="empty">Nur die neuesten 300 werden gezeigt. Such genauer, um ältere zu finden.</p>' : '');
}
function vList() {
  const ym = ymNow(), T = today(), s = summary(S, ym, T), l = daysOf(S, ym, T);
  return `${panel(`${monthHead()}${LISTSEG()}${hero('Ausgegeben', eur(s.fix + s.spent), `<p class="sub">${s.tx.length} ${s.tx.length === 1 ? 'Buchung' : 'Buchungen'} in diesem Monat</p>`, dayScale(l.map(d => ({ day: +d.date.slice(8), v: d.tx.reduce((a, t) => a - (isFree(t) ? t.amount : 0), 0) })), l.findIndex(d => d.date === T)))}`)}
  <section><input id="search" type="search" placeholder="Suchen in allen Monaten" aria-label="Suchen" value="${esc(UI.q)}">
  ${UI.cat || UI.q ? '' : scanLink('Kontoauszug einlesen')}${UI.cat ? `<div class="chips"><button aria-pressed="true" data-a="cat" data-v="">${KINDS[UI.cat]?.[0] || CATS[UI.cat]} ✕</button></div>` : ''}${accChips()}<div id="res">${listHtml()}</div></section>`;
}
const TYP = ['Miete|wohnen', 'Strom|wohnen', 'Internet|netz', 'Handyvertrag|netz', 'Rundfunkbeitrag|wohnen', 'Haftpflicht|vers', 'Kfz-Versicherung|vers', 'Deutschlandticket|mobil', 'Netflix|abos', 'Spotify|abos', 'Fitnessstudio|gesund'];
function vRec() {
  const T = today(), act = S.rec.filter(r => !r.until || r.until >= T), old = S.rec.filter(r => !act.includes(r));
  const sum = l => l.reduce((a, r) => a + perMonth(r), 0), sub = r => { const c = cancelBy(r, T); return r.until ? `endet am ${dLong(r.until)}` : `${FREQ[r.freq]}, ${dShort(dueOn(r, r.next))}${r.acc ? `, ${esc(accName(r.acc))}` : ''}${c && c.by >= T ? `<br>kündbar bis ${dShort(c.by)}` : ''}`; };
  const G = [['Einnahmen', act.filter(r => INCOME.includes(r.cat))], ['Fixkosten und Abos', act.filter(r => !INCOME.includes(r.cat) && r.cat !== 'sparen')], ['Sparen', act.filter(r => r.cat === 'sparen')]];
  const fix = -sum(G[1][1]), have = new Set(S.rec.map(r => r.name)), typ = TYP.filter(t => !have.has(t.split('|')[0]));
  const pay = sum(G[0][1]);
  return `${panel(`${pageHead('Verträge')}${LISTSEG()}${hero('Fixkosten im Monat', eur(fix), `<p class="sub">${eur0(fix * 12)} im Jahr${pay > 0 ? `, ${Math.round(fix / pay * 100)} Prozent deiner Einnahmen` : ''}</p>`, pay > 0 ? partScale(fix / pay, ' %') : '')}`)}
  ${G.filter(g => g[1].length).map(([t, l]) => `<section><div class="hd"><h2>${t}</h2><span class="sub">${eur(Math.abs(sum(l)))} im Monat</span></div><ul class="list">${l.sort((a, b) => Math.abs(perMonth(b)) - Math.abs(perMonth(a))).map(r => rowRec(r, sub(r))).join('')}</ul></section>`).join('')}
  ${deadlineBlock()}${aboBlock()}${bonusBlock()}
  <section><div class="hd"><h2>Hinzufügen</h2></div><div class="chips wrap">${S.rec.some(r => r.cat === 'gehalt') ? '' : '<button data-a="new-rec" data-v="Gehalt|gehalt">Gehalt</button>'}${typ.map(t => `<button data-a="new-rec" data-v="${t}">${t.split('|')[0]}</button>`).join('')}<button data-a="new-rec" data-v="|">Etwas anderes</button></div></section>
  ${old.length ? `<section><div class="hd"><h2>Beendet</h2></div><ul class="list">${old.map(r => rowRec(r, `beendet am ${dLong(r.until)}`)).join('')}</ul></section>` : ''}`;
}
function vStat() {
  const T = today(), c = cur(), ms = [5, 4, 3, 2, 1, 0].map(i => { const ym = shiftMonth(c, -i), s = summary(S, ym, T); return { ym, s, out: s.fix + s.spent }; }), sel = ms.find(m => m.ym === UI.stat) || ms[5];
  const max = Math.max(1, ...ms.map(m => Math.max(m.out, m.s.income))), av = averages(S, sel.ym, T), cats = Object.entries(sel.s.cats).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), top = cats[0]?.[1] || 1, f = forecast(S, T);
  return `${panel(`${pageHead('Auswertung')}${MONTHSEG()}${hero(`Ausgegeben im ${mName(sel.ym)}`, eur(sel.out), `<p class="sub">Eingenommen ${eur(sel.s.income)}, gespart ${eur(sel.s.saved)}</p>`)}`)}
  <section><div class="cols">${ms.map(m => `<button data-a="stat" data-v="${m.ym}" aria-pressed="${m === sel}" aria-label="${mName(m.ym)}: ausgegeben ${eur(m.out)}, eingenommen ${eur(m.s.income)}"><span class="p"><i style="height:${Math.max(0, m.out / max * 96)}%"></i>${m.s.income ? `<u style="bottom:${m.s.income / max * 96}%"></u>` : ''}</span><span>${df({ month: 'short' })(m.ym + '-15')}</span></button>`).join('')}</div>
  <div class="key"><span><i></i>Ausgaben</span><span><u></u>Einnahmen</span></div></section>
  ${curveBlock(sel.ym)}${flowBlock(sel.ym)}
  <section><div class="hd"><h2>Wofür</h2></div>${cats.length ? cats.map(([k, v]) => { const a = av.cats[k] || 0, d = v - a; return `<button class="bud" data-a="cat" data-v="${k}" data-m="${sel.ym}"><div class="l"><b>${CATS[k]}</b><span>${eur(v)}</span></div><div class="bar"><i style="--c:${COL[k]};width:${v / top * 100}%"></i></div>${av.n ? `<small class="sub">${sel.ym === c ? (a > 500 ? `sonst etwa ${eur0(a)} im ganzen Monat` : 'sonst selten') : Math.abs(d) < 500 ? 'wie sonst' : `${eur0(Math.abs(d))} ${d > 0 ? 'mehr' : 'weniger'} als sonst`}</small>` : ''}</button>`; }).join('') : '<p class="empty">In diesem Monat gibt es noch keine Ausgaben.</p>'}</section>
  ${shopBlock(sel.ym)}${setBlock()}
  <section><div class="hd"><h2>Kontostand, nächste 6 Wochen</h2></div>${f ? `<p id="lineTxt">Tiefster Stand: ${eur(f.low.b)} am ${dShort(f.low.date)}</p><svg class="line" id="line" role="img" aria-label="Vorschau des Kontostands, tiefster Stand ${eur(f.low.b)} am ${dLong(f.low.date)}"></svg><p class="sub">Gerechnet mit deinen Verträgen, ohne spontane Ausgaben.</p>` : '<p class="sub">Trag deinen Kontostand ein, dann siehst du, wie er sich entwickelt.</p><button class="btn sec" data-a="balance">Kontostand eintragen</button>'}</section>
  ${reportBlock()}`;
}
function drawLine() {
  const svg = $('#line'), f = svg && forecast(S, today()); if (!f) return;
  const w = svg.clientWidth, h = 170, n = 42, vals = f.pts.map(p => p.b), hi = Math.max(...vals, 0), lo = Math.min(...vals, 0), span = hi - lo || 1;
  const x = d => 4 + daysBetween(today(), d) / n * (w - 8), y = v => 22 + (hi - v) / span * (h - 54);
  let path = '', prev;
  for (const p of f.pts) { path += prev ? `H${x(p.date)}V${y(p.b)}` : `M${x(p.date)} ${y(p.b)}`; prev = p; }
  path += `H${w - 4}`;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path d="M0 ${y(0)}H${w}" stroke="var(--line)" stroke-width="1"/>${ln(path)}${dot(x(f.low.date), y(f.low.b))}<g id="cross" visibility="hidden"><path stroke="var(--ink)" d="M0 14V${h - 24}"/><circle r="5" fill="var(--ink)" stroke="var(--card)" stroke-width="2"/></g><text x="4" y="${h - 6}">heute</text><text x="${w - 4}" y="${h - 6}" text-anchor="end">${dShort(f.end)}</text>`;
  svg.onpointermove = svg.onpointerdown = e => {
    const d = Math.max(0, Math.min(n, Math.round((e.clientX - svg.getBoundingClientRect().left - 4) / (w - 8) * n))), date = addDays(today(), d), p = f.pts.filter(p => p.date <= date).pop(), g = $('#cross');
    g.setAttribute('visibility', 'visible'); g.setAttribute('transform', `translate(${x(date)} 0)`); $('circle', g).setAttribute('cy', y(p.b));
    $('#lineTxt').textContent = `${dShort(date)}: ${eur(p.b)}${p.date === date && p.n ? `, ${p.n}` : ''}`;
  };
}
const isIOS = /iPhone|iPad/.test(navigator.userAgent), installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
function vHello() {
  /* Auf dem iPhone hat die App auf dem Home-Bildschirm einen anderen Speicher als Safari. Deshalb erst installieren, dann eintragen. */
  if (isIOS && !installed && !UI.skip && !PREVIEW) return `<div class="hello">${panel(`${dialPlain()}<h1>Leg die App zuerst auf deinen Home-Bildschirm.</h1><p>Dann läuft sie im Vollbild und ohne Internet, und deine Daten bleiben erhalten.</p>`)}<section><ol><li>Tippe in Safari auf <b>Teilen</b>. Je nach iOS-Version steckt das hinter den drei Punkten.</li><li>Wähle <b>Zum Home-Bildschirm</b>.</li><li>Öffne die App über das neue Symbol und trag dort alles ein.</li></ol><p class="sub">Einträge aus Safari erscheinen später nicht in der App auf dem Home-Bildschirm.</p><button class="btn sec" data-a="skip">Nur im Browser ausprobieren</button></section></div>`;
  return `<div class="hello">${panel(`${dialPlain()}<h1>Sieh sofort, was du noch ausgeben kannst.</h1><p>Trag ein, was du weißt. Den Rest kannst du später ergänzen. Alles bleibt auf diesem Gerät.</p>`)}
  <section><form id="helloF"><label><span>Kontostand heute</span><input name="bal" inputmode="decimal" placeholder="z. B. 1.240,50"></label>
  <div class="two"><label><span>Gehalt, netto</span><input name="inc" inputmode="decimal" placeholder="z. B. 2.100"></label><label><span>Kommt am</span><select name="incDay">${dayOpts(1)}</select></label></div>
  <div class="two"><label><span>Miete</span><input name="rent" inputmode="decimal" placeholder="z. B. 650"></label><label><span>Geht ab am</span><select name="rentDay">${dayOpts(1)}</select></label></div>
  <p class="err" role="alert" hidden></p><button class="btn">Loslegen</button></form></section>
  <section><button class="btn sec" data-a="demo">Mit Beispieldaten ansehen</button><button class="btn sec" data-a="import">Sicherung laden</button>${HASSNAPS ? '<button class="btn sec" data-a="snaps">Früheren Stand zurückholen</button>' : ''}</section></div>`;
}
const dayOpts = (v, max = 31) => Array.from({ length: max }, (_, i) => `<option value="${i + 1}" ${i + 1 === v ? 'selected' : ''}>${i + 1}.</option>`).join('');

/* ---- Eingabeblätter ---- */
let F = null;
const D = () => $('#sheet');
function sheet(title, html) { D().innerHTML = `<div class="body"><header class="top"><h1>${title}</h1><button type="button" class="ib" data-a="close" aria-label="Schließen">${ic('x')}</button></header>${html}</div>`; if (!D().open) D().showModal(); D().scrollTop = 0; }
const close = () => { F = null; if (D().open) D().close(); };
const catOpts = (inc, v) => (inc ? INCOME : EXPENSE).map(c => `<option value="${c}" ${c === v ? 'selected' : ''}>${CATS[c]}</option>`).join('');
/* mode: new = neue Buchung, tx = Buchung ändern, rec = Vertrag anlegen oder ändern */
function entry(o) {
  F = { mode: 'new', inc: false, note: '', amount: null, cat: '', date: today(), freq: '', touched: {}, ...o };
  const e = F.obj, rec = F.mode === 'rec', r = F.mode === 'tx' && e.rid && S.rec.find(x => x.id === e.rid);
  sheet({ new: 'Eintragen', extra: 'Nur für die Steuer', tx: 'Buchung', rec: e ? 'Vertrag' : 'Vertrag anlegen' }[F.mode], `<form id="entry" style="padding:0" novalidate>
  ${F.mode === 'new' && !F.goal && !F.filled ? `<input id="q" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" placeholder="12,50 Rewe gestern" aria-label="Betrag, Text und Datum in einer Zeile"><div class="chips" id="sug"></div>${UI.ck ? '' : '<button type="button" class="link" data-a="lines">Mehrere Zeilen einfügen</button>'}${UI.ck ? '' : scanLink('Kontoauszug oder Gehalt einlesen')}` : ''}
  ${F.mode === 'extra' ? '<p class="sub">Zählt für die Steuer, aber nicht als Ausgabe in deinem Monat.</p>' : ''}${F.goal || F.mode === 'extra' ? '' : `<div class="seg${F.mode === 'new' ? ' tri' : ''}"><button type="button" data-a="inc" data-v="" aria-pressed="${!F.inc}">Ausgabe</button><button type="button" data-a="inc" data-v="1" aria-pressed="${F.inc}">Einnahme</button>${F.mode === 'new' ? '<button type="button" data-a="move-new">Umbuchung</button>' : ''}</div>`}
  <div class="two"><label><span>Betrag in €</span><input class="amt" name="amount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${F.amount ? plain(F.amount) : ''}"></label>
  <label><span>${rec ? 'Nächste Zahlung' : 'Datum'}</span><input name="date" type="date" value="${F.date}"></label></div>
  <label><span>${rec ? 'Name' : 'Wofür'}</span><input name="note" autocomplete="off" maxlength="80" value="${esc(F.note)}"></label>
  ${F.goal || F.mode === 'extra' ? '' : `<label><span id="catLab">Kategorie</span><select name="cat">${catOpts(F.inc, F.cat || (F.inc ? 'gehalt' : 'sonst'))}</select></label>`}
  ${accField()}${F.goal || r || F.mode === 'extra' ? '' : `<label><span>Wiederholt sich</span><select name="freq">${rec ? '' : '<option value="">nie</option>'}${Object.entries(FREQ).map(([k, t]) => `<option value="${k}" ${k === F.freq ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}
  ${rec ? `<div id="extInc">${wdField()}</div><div id="ext"><div class="two"><label><span>Laufzeit bis</span><input name="end" type="date" value="${e?.end || ''}"></label><label><span>Kündigungsfrist</span><select name="notice">${[0, 1, 2, 3, 6].map(m => `<option value="${m}" ${m === (e?.notice ?? 1) ? 'selected' : ''}>${m ? m + (m === 1 ? ' Monat' : ' Monate') : 'keine'}</option>`).join('')}</select></label></div>
  <label><span>Verlängert sich danach um</span><select name="renew">${[[0, 'gar nicht oder unbekannt'], [1, '1 Monat'], [12, '1 Jahr'], [24, '2 Jahre']].map(([v, t]) => `<option value="${v}" ${v === (e?.renew || 0) ? 'selected' : ''}>${t}</option>`).join('')}</select></label><p class="sub" style="margin-top:8px">Mit Laufzeit erinnert dich die App 45 Tage vor dem letzten Kündigungstag. Du siehst das beim Öffnen auf der Startseite.</p></div>` : ''}
  ${r ? `<label class="chk"><input type="checkbox" name="carry"><span style="margin:0;color:inherit;font-size:17px">Betrag auch für künftige Zahlungen</span></label><button type="button" class="link" data-a="edit-rec" data-v="${r.id}">Vertrag „${esc(r.name)}“ öffnen</button>` : ''}
  ${setField()}${bonusFields()}${F.goal ? '' : taxFields()}<div id="same"></div><p class="err" role="alert" hidden></p><button class="btn">Speichern</button>
  ${rec && e && !e.until && !F.inc && e.cat !== 'sparen' ? '<button type="button" class="btn sec" data-a="cancel">Kündigung schreiben</button>' : ''}${rec && e ? (e.until ? `<button type="button" class="btn sec" data-a="resume">Vertrag fortsetzen</button>` : `<button type="button" class="btn sec" data-a="stop">Vertrag beenden</button>`) : ''}
  ${e ? `<button type="button" class="btn del" data-a="del">Löschen</button>` : ''}</form>`);
  if ($('#q')) { suggest(''); $('#q').focus(); }
  extToggle(); taxSync(); drawDocs();
}
const extToggle = () => { const x = $('#ext'); if (x) { x.hidden = F.inc; $('#extInc').hidden = !F.inc; } };
function setInc(v, cat) {
  if (F.inc === v && !cat) return;
  F.inc = v; $$('#entry .seg [data-a=inc]').forEach(b => b.setAttribute('aria-pressed', String(!!b.dataset.v === v)));
  $('[name=cat]').innerHTML = catOpts(v, cat || (v ? 'einnahme' : 'sonst')); extToggle(); taxSync();
}
function suggest(q) {
  const seen = {}, n = norm(q), T = today();
  for (const t of S.tx) if (!t.rid && t.note && !t.goal) { const k = norm(t.note), o = seen[k] ||= { n: 0, t }; if (daysBetween(t.date, T) < 120) o.n++; if (t.date >= o.t.date) o.t = t; }
  const l = Object.entries(seen).filter(([k]) => !n || (k.startsWith(n) && k !== n)).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  const us = q || UI.ck || F.date !== T ? [] : usual(S, T, 3), uk = new Set(us.map(x => x.key));
  $('#sug').innerHTML = us.map(x => `<button type="button" data-a="usual" data-v="${esc(x.key)}" aria-label="${esc(x.name)} mit ${eur(x.amount)} sofort eintragen">${esc(x.name)}<small>${eur(x.amount)}</small></button>`).join('') + l.filter(([k]) => !uk.has(k)).map(([, o]) => `<button type="button" data-a="sug" data-v="${o.t.id}">${esc(o.t.note)}</button>`).join('');
}
function fromQuick() {
  const p = parseQuick($('#q').value, today()), f = $('#entry'), w = payWith(S, p.note); if (f.acc) p.note = w.note;
  if (!F.touched.amount) f.amount.value = p.amount ? plain(p.amount) : '';
  if (!F.touched.note) f.note.value = p.note;
  if (!F.touched.date) f.date.value = p.date || today();
  if (!F.touched.freq) f.freq.value = p.freq || '';
  if (!F.touched.cat) autoCat(p.plus);
  taxSync(); setSync(f); accSync(f, w);
  suggest(p.amount ? '\u0000' : p.note);
}
function autoCat(plus) {
  const f = $('#entry'); if (!f?.cat || F.touched.cat) return;
  /* „Erstattung Deutschlandticket“ ist Geld vom Arbeitgeber, „Deutschlandticket“ die Ausgabe. */
  const own = Object.hasOwn(S.rules, norm(f.note.value)), b = own ? null : plus || (F.touched.inc && F.inc) ? guessBonus(f.note.value) : bonusIncome(f.note.value), g = b ? bonusCat(b) : guessCat(f.note.value, S.rules), inc = g ? INCOME.includes(g) : plus || (F.touched.inc && F.inc);
  if (F.touched.inc && g && inc !== F.inc) return;
  setInc(!!inc, g || (inc ? 'einnahme' : 'sonst'));
  $('#catLab').textContent = g ? 'Kategorie, automatisch erkannt' : 'Kategorie';
}
function submitEntry(f) {
  const a = parseAmount(f.amount.value), date = f.date.value, note = f.note.value.trim(), e = F.obj, mode = F.mode, goal = F.goal;
  const err = !a ? 'Gib einen Betrag ein, zum Beispiel 12,50.' : !validIso(date) ? 'Wähle ein Datum.' : date < '2000-01-01' ? 'Das Datum liegt zu weit zurück.' : mode === 'rec' && !note ? 'Gib dem Vertrag einen Namen.' : '';
  if (err) return showErr(f, err);
  const tx = goal ? { tax: null } : readTax(f), files = F.docs?.length ? [...F.docs] : null; if (tx.err) return showErr(f, tx.err);
  const bo = goal ? null : readBonus(f, a); if (bo?.err) return showErr(f, bo.err);
  const extra = { ...(tx.tax ? { tax: tx.tax } : {}), ...(files ? { docs: files } : {}), ...(bo ? { bonus: bo.bonus } : {}), ...(f.set?.value ? { set: f.set.value } : {}), ...(f.acc?.value ? { acc: f.acc.value } : {}) }, back0 = UI.ck;
  if (mode === 'extra') {
    const o = { id: e?.id || uid(), date, amount: TAX[tx.tax.k].inc ? a : -a, note: note || TAX[tx.tax.k].name, ...extra };
    close(); UI.ty = Math.max(firstTaxYear, Math.min(+today().slice(0, 4), +date.slice(0, 4)));
    return change('Gespeichert', () => { S.tax.extra = [...S.tax.extra.filter(t => t.id !== o.id), o]; });
  }
  const cat = goal ? 'sparen' : f.cat.value, amount = INCOME.includes(cat) ? bo?.amount ?? a : -a, freq = f.freq?.value || '', back = !goal && amount < 0 && !!f.back?.checked, nk = norm(note), all = f.all?.checked, day = +date.slice(8);
  const n0 = S.tx.length, F0 = F;
  change(bo?.cut ? `Gespeichert, ${eur(bo.cut)} normales Gehalt abgezogen` : 'Gespeichert', () => {
    if (note && mode !== 'rec' && !goal) S.rules[norm(note)] = cat;
    /* Bei Verträgen gilt die Steuerwahl für alle Zahlungen mit diesem Namen. */
    if ((mode === 'rec' || (mode === 'new' && freq)) && note) { if (tx.tax) S.tax.rules[norm(note)] = tx.tax.k; else if (e) delete S.tax.rules[norm(note)]; }
    /* Erstattung: bei Verträgen für alle Zahlungen, bei einer Buchung nur für diese. */
    if ((mode === 'rec' || (mode === 'new' && freq)) && nk && (back || Object.hasOwn(S.backs, nk))) S.backs[nk] = back;
    if (!freq && amount < 0 && back !== (S.backs[nk] ?? false)) extra.back = back;
    learnBack(bo?.bonus);
    if (mode === 'rec') {
      const x = f.end.value && !F.inc ? { end: f.end.value, notice: +f.notice.value, renew: +f.renew.value } : { end: null, notice: 0, renew: 0 };
      const v = { name: note, amount, cat, freq, next: date, acc: extra.acc || null, wd: F0.inc && f.wd.value || null, ...x };
      if (e) { const r = S.rec.find(r => r.id === e.id); if (r.next !== date) r.day = day; Object.assign(r, v); } else S.rec.push({ id: uid(), day, ...v });
    } else if (mode === 'tx') {
      const t = S.tx.find(t => t.id === e.id), r = t.rid && S.rec.find(r => r.id === t.rid);
      if (f.carry?.checked && r) r.amount = amount;
      if (all) S.tx.forEach(x => { if (norm(x.note) === norm(e.note) && INCOME.includes(x.cat) === INCOME.includes(cat)) x.cat = cat; });
      for (const k of ['tax', 'docs', 'bonus', 'back', ...(f.set ? ['set'] : []), ...(f.acc ? ['acc'] : [])]) delete t[k]; Object.assign(t, { amount, date, note, cat }, extra);
      if (freq) { const id = uid(); t.rid = id; S.rec.push({ id, name: note || CATS[cat], amount, cat, freq, day, next: advance(date, freq, day), acc: extra.acc || null }); }
    } else if (freq) S.rec.push({ id: uid(), name: note || CATS[cat], amount, cat, freq, day, next: date, acc: extra.acc || null });
    else S.tx.push({ id: uid(), date, amount, note, cat, c: Date.now(), ...(goal ? { goal } : {}), ...extra });
  });
  const auto = S.tx.length - n0;
  if (freq && mode !== 'tx') toast(auto > 1 ? `Gespeichert und ${auto} vergangene Zahlungen eingetragen` : 'Gespeichert, läuft ab jetzt automatisch', true);
  close(); backToCheck(back0);
}
const showErr = (f, t) => { const p = $('.err', f); p.textContent = t; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); };

function budgetSheet() {
  const av = averages(S, cur(), today()), any = Object.values(av.cats).some(v => v > 500);
  sheet('Budgets im Monat', `<form id="budF" style="padding:0"><p class="sub">Leer heißt: kein Budget.${any ? ' Grau steht dein Durchschnitt der letzten Monate.' : ''}</p>${any ? '<button type="button" class="btn sec" data-a="bud-fill">Durchschnitt übernehmen</button>' : ''}
  ${EXPENSE.filter(c => c !== 'sparen').map(c => `<label class="two" style="align-items:center"><span style="margin:0;color:inherit;font-size:17px">${CATS[c]}</span><input class="amt" name="${c}" inputmode="decimal" autocomplete="off" value="${S.budgets[c] ? plain(S.budgets[c]).replace(',00', '') : ''}" ${av.cats[c] > 500 ? `data-avg="${Math.round(av.cats[c] / 1000) * 10}" placeholder="${shy(Math.round(av.cats[c] / 1000) * 1000)}"` : ''}></label>`).join('')}<label class="chk gap"><input type="checkbox" name="roll" ${S.settings.roll ? 'checked' : ''}><span class="t">Rest in den nächsten Monat mitnehmen</span></label><p class="sub">Was übrig bleibt, kommt dazu. Was zu viel war, wird abgezogen.${S.settings.roll ? ` Gezählt wird seit ${mName(S.settings.roll)}.` : ''}</p><p class="err" role="alert" hidden></p><button class="btn">Speichern</button></form>`);
}
function goalSheet(id) {
  const g = S.goals.find(g => g.id === id), i = g && goalInfo(S, g, today()); F = { goalId: id };
  sheet(g ? esc(g.name) : 'Sparziel anlegen', `<form id="goalF" style="padding:0">${g ? `<p class="sub">${eur(i.saved)} gespart, es fehlen ${eur(Math.max(0, g.target - i.saved))}.</p><button type="button" class="btn sec" data-a="goal-pay">Extra einzahlen</button>` : ''}
  <label><span>Wofür sparst du?</span><input name="name" maxlength="60" value="${esc(g?.name)}" placeholder="z. B. Urlaub"></label>
  <div class="two"><label><span>Ziel in €</span><input class="amt" name="target" inputmode="decimal" value="${g ? plain(g.target) : ''}"></label><label><span>Schon da in €</span><input class="amt" name="start" inputmode="decimal" value="${g ? plain(g.start) : ''}" placeholder="0"></label></div>
  <div class="two"><label><span>Rate im Monat in €</span><input class="amt" name="rate" inputmode="decimal" value="${i?.rate ? plain(i.rate) : ''}" placeholder="keine"></label><label><span>Am</span><select name="day">${dayOpts(i?.rec?.day || 1)}</select></label></div>
  <p class="sub" style="margin-top:8px">Die Rate trägt die App jeden Monat selbst ein. Überwiesen wird dabei nichts, das machst du bei deiner Bank.</p><p class="err" role="alert" hidden></p><button class="btn">Speichern</button>${g ? '<button type="button" class="btn del" data-a="goal-del">Ziel löschen</button>' : ''}</form>`);
}
const nextDay = day => { const T = today(), d = onDay(T.slice(0, 7), day); return d > T ? d : onDay(shiftMonth(T.slice(0, 7), 1), day); };
function settingsSheet() {
  const st = S.settings, b = balanceNow(S, today());
  sheet('Einstellungen', `<ul class="list"><li><button class="row" data-a="balance"><span class="m"><b>Kontostand</b><small>${b === null ? 'noch nicht eingetragen' : 'abgleichen, wenn er nicht mehr stimmt'}</small></span><span class="a">${b === null ? '' : eur(b)}</span></button></li></ul>
  <label><span>Mein Monat beginnt</span><select id="startDay">${payRec(S) ? `<option value="pay" ${typeof startOf(S) === 'number' ? '' : 'selected'}>mit dem Gehalt, etwa am ${payRec(S).day}.</option>` : ''}${Array.from({ length: 28 }, (_, i) => `<option value="${i + 1}" ${startOf(S) === i + 1 ? 'selected' : ''}>immer am ${i + 1}.</option>`).join('')}</select></label><p class="sub" style="margin-top:6px">${payRec(S) ? 'Kommt das Gehalt früher oder später, richtet sich der Monat nach dem Datum der Buchung. „Noch frei“ reicht so genau bis zum nächsten Gehalt.' : 'Trag dein Gehalt unter Verträge ein, dann kann der Monat mit dem Gehalt beginnen.'}</p>
  ${scanSettings()}${lookSettings()}${remindSettings()}${hideSettings()}${lockSettings()}<section><h2>Sicherung</h2><p class="sub">Deine Daten und Belege liegen nur auf diesem Handy. Geht es verloren, hilft nur eine Sicherung. ${st.lastBackup ? `Letzte Sicherung: ${dLong(st.lastBackup)}.` : 'Bisher gibt es keine.'} Die Datei ist mit deinem Passwort verschlüsselt.</p>
  ${PREVIEW ? '<p class="sub">In dieser Vorschau lassen sich keine Dateien speichern.</p>' : '<button class="btn sec" data-a="export">Sicherung speichern</button>'}<button class="btn sec" data-a="import">Sicherung laden</button>${st.bk ? '<button class="btn sec" data-a="pass-change">Passwort ändern</button>' : ''}</section>
  ${PREVIEW ? '' : '<section><h2>Frühere Stände</h2><p class="sub">Etwas Falsches gelöscht? Die App hebt die letzten 14 Tage auf, an denen du sie benutzt hast.</p><button class="btn sec" data-a="snaps">Früheren Stand zurückholen</button></section><section><h2>Tabelle</h2><p class="sub">Alle Buchungen als CSV-Datei. Sie ist nicht verschlüsselt, jeder mit der Datei kann sie lesen.</p><button class="btn sec" data-a="csv">Tabelle speichern</button></section>'}
  <section><h2>Alles löschen</h2><p class="sub">Entfernt alle Einträge von diesem Gerät.</p><button class="btn del" data-a="wipe">Alle Daten löschen</button></section>`);
}
function balanceSheet() { const b = balanceNow(S, today()); sheet('Kontostand', `<form id="balF" style="padding:0"><p class="sub">Sieh in deiner Banking-App nach und trag den Stand von jetzt ein. Ab hier rechnet die App weiter.</p><label><span>Stand in €</span><input class="amt" name="b" inputmode="text" autocomplete="off" value="${b === null ? '' : (b < 0 ? '-' : '') + plain(b)}" placeholder="z. B. 1.240,50"></label>${b === null ? '' : '<label class="chk gap"><input type="checkbox" name="fix" checked><span class="t">Unterschied als „Nicht zugeordnet“ eintragen</span></label>'}<p class="err" role="alert" hidden></p><button class="btn">Speichern</button></form>`); }
const parseSigned = s => { s = s.trim().replace('−', '-'); if (/^-?0([.,]0*)?$/.test(s)) return 0; const a = parseAmount(s); return a === null ? null : s[0] === '-' ? -a : a; };

let READY = null;
async function give(name, text, type) {
  hold();
  const file = text instanceof File ? text : new File([text], name, { type });
  if (isIOS && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; }
    /* Dauert das Packen zu lange, verlangt iOS einen neuen Fingertipp. */
    catch (e) { if (e.name === 'NotAllowedError') { READY = file; sheet('Datei ist fertig', '<button class="btn" data-a="give-now">Speichern oder teilen</button>'); } return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
/* ---- Bedienung ---- */
const A = {
  tab: v => { UI.tab = v; UI.cat = ''; UI.q = ''; delete UI.acc; if (v === 'home') UI.ym = null; render(); scrollTo(0, 0); },
  month: v => { UI.ym = shiftMonth(ymNow(), +v); render(); },
  drill: v => { if (v === 'rec') return A.tab('rec'); UI.tab = 'list'; UI.cat = v; UI.q = ''; render(); scrollTo(0, 0); },
  cat: (v, b) => { UI.tab = 'list'; UI.cat = v; UI.q = ''; if (b.dataset.m) UI.ym = b.dataset.m; render(); scrollTo(0, 0); },
  stat: v => { UI.stat = v; render(); },
  add: () => entry({}),
  close, settings: settingsSheet, balance: balanceSheet, budgets: budgetSheet, goal: v => goalSheet(v),
  'edit-tx': v => { const t = S.tx.find(t => t.id === v); entry({ mode: 'tx', obj: { ...t }, note: t.note, amount: t.amount, cat: t.cat, date: t.date, inc: INCOME.includes(t.cat), goal: t.goal, touched: { cat: 1 } }); },
  'edit-rec': v => { const r = S.rec.find(r => r.id === v); if (r.goal) return goalSheet(r.goal); entry({ mode: 'rec', obj: { ...r }, note: r.name, amount: r.amount, cat: r.cat, date: r.next, freq: r.freq, inc: INCOME.includes(r.cat), touched: { cat: 1 } }); },
  'new-rec': v => { const [n, c] = v.split('|'); entry({ mode: 'rec', note: n, cat: c, inc: INCOME.includes(c), freq: 'm1', touched: c ? { cat: 1 } : {} }); (n ? $('#entry').amount : $('#entry').note).focus(); },
  inc: v => { F.touched.inc = 1; setInc(!!v); },
  sug: v => { const t = S.tx.find(t => t.id === v); $('#q').value = t.note + ' '; F.touched = {}; fromQuick(); setInc(INCOME.includes(t.cat), t.cat); $('#entry').amount.placeholder = 'zuletzt ' + shy(t.amount); $('#entry').amount.focus(); },
  del: () => { const { mode, obj } = F, back0 = UI.ck; close(); change('Gelöscht', () => { if (mode === 'rec') { S.rec = S.rec.filter(r => r.id !== obj.id); } else if (mode === 'extra') S.tax.extra = S.tax.extra.filter(t => t.id !== obj.id); else S.tx = S.tx.filter(t => t.id !== obj.id); }); backToCheck(back0); },
  stop: () => { const id = F.obj.id; close(); change('Vertrag beendet, ab morgen wird nichts mehr eingetragen', () => { S.rec.find(r => r.id === id).until = today(); }); },
  resume: () => { const id = F.obj.id; close(); change('Vertrag läuft weiter', () => { const r = S.rec.find(r => r.id === id); r.until = null; while (r.next <= today()) r.next = advance(r.next, r.freq, r.day); }); },
  undo: () => { if (!undo) return; S = JSON.parse(undo); undo = null; save(); $('#toast').hidden = true; render(); },
  dismiss: v => change('Ausgeblendet', () => { S.dismissed[v] = 1; }),
  'take-abo': v => { const d = detect(S).find(d => d.key === v); if (d) change(`${d.name} läuft jetzt automatisch`, () => { const id = uid(); S.rec.push({ id, name: d.name, amount: d.amount, cat: d.cat, freq: d.freq, day: d.day, next: d.next }); S.tx.forEach(t => { if (d.ids.includes(t.id)) t.rid = id; }); }); },
  'bud-fill': () => $$('#budF input').forEach(i => { if (!i.value && i.dataset.avg) i.value = i.dataset.avg; }),
  'goal-pay': () => { const g = S.goals.find(g => g.id === F.goalId); entry({ goal: g.id, note: g.name }); $('#entry').amount.focus(); },
  'goal-del': () => { const id = F.goalId; close(); change('Sparziel gelöscht', () => { S.goals = S.goals.filter(g => g.id !== id); S.rec = S.rec.filter(r => r.goal !== id); S.tx.forEach(t => { if (t.goal === id) delete t.goal; }); }); },
  demo: () => { S = demoState(today()); save(); render(); scrollTo(0, 0); },
  'clear-demo': () => { S = freshState(); undo = null; UI = { tab: 'home', ym: null, q: '', cat: '', stat: null }; save(); render(); },
  skip: () => { UI.skip = 1; render(); },
  wipe: (v, b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich alles löschen?'; return; } close(); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.defekt'); localStorage.removeItem(LOCKKEY); } catch {} LOCKED = false; DEK = NEXT = DRAFT = null; HASSNAPS = false; SNAPDAY = ''; docs.wipe().catch(() => {}); snaps.wipe().catch(() => {}); A['clear-demo'](); toast('Alle Daten gelöscht'); },
  import: () => { hold(); $('#file').click(); },
  'give-now': async () => { const f = READY; READY = null; close(); if (f && await give(f.name, f, f.type)) { if (f.name.startsWith('finanzen-sicherung')) { S.settings.lastBackup = today(); S.settings.changes = 0; save(); render(); } toast('Gespeichert'); } },
  export: async () => { if (!S.settings.bk) return passSheet(); const t = today(), pics = {}, { bk, ...rest } = S.settings; for (const { id } of docRefs(S)) { try { const d = await docs.get(id); if (d) pics[id] = { type: d.type, d: await toB64(d.buf) }; } catch {} }
    if (await give(`finanzen-sicherung-${t}.json`, await packBackup(bk, JSON.stringify({ ...S, settings: { ...rest, lastBackup: t, changes: 0 }, docs: pics })), 'application/json')) { S.settings.lastBackup = t; S.settings.changes = 0; save(); close(); render(); toast('Sicherung erstellt'); } },
  csv: () => { const q = s => '"' + String(s).replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""') + '"'; give(`finanzen-${today()}.csv`, '\ufeffDatum;Betrag;Text;Kategorie;Konto\r\n' + [...S.tx, ...S.moves.flatMap(m => [{ ...m, amount: -m.amount, acc: m.from }, { ...m, acc: m.to }])].sort((a, b) => a.date < b.date ? -1 : 1).map(t => [t.date.split('-').reverse().join('.'), (t.amount < 0 ? '-' : '') + plain(t.amount), q(t.note), q(CATS[t.cat] || 'Umbuchung'), q(accName(t.acc))].join(';')).join('\r\n'), 'text/csv'); },
  ...A_TAX, ...A_SONDER, ...A_WEALTH, ...A_LOCK, ...A_EINBLICK, ...A_LESEN, ...A_KONTEN,
  payday: () => change('Dein Monat beginnt jetzt mit dem Gehalt', () => { UI.ym = null; S.settings.payday = true; })
};
const SUBMITS = { ...SUB_TAX, ...SUB_WEALTH, ...SUB_LOCK, ...SUB_EINBLICK, ...SUB_LESEN, ...SUB_KONTEN };
document.addEventListener('click', e => {
  if (e.target === D()) return close();
  const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v, b);
});
$$('nav [data-tab]').forEach(b => { b.onclick = () => A.tab(b.dataset.tab); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.form?.id === 'lockF') { const c = lockMeta()?.code; if (c?.num && t.value.length === c.n) t.form.requestSubmit(); }
  else if (lesenInput(t)) return;
  else if (t.id === 'search') { UI.q = t.value; $('#res').innerHTML = listHtml(); }
  else if (t.id === 'q') fromQuick();
  else if (t.form?.id === 'entry') {
    F.touched[t.name] = 1;
    if (t.name === 'note' && !F.obj && F.mode !== 'extra') { autoCat(); accSync(t.form); }
    if (t.name === 'cat' && F.mode === 'tx' && F.obj.note) { const n = S.tx.filter(x => x.id !== F.obj.id && norm(x.note) === norm(F.obj.note) && x.cat !== t.value).length; $('#same').innerHTML = n ? `<label class="chk"><input type="checkbox" name="all" checked><span style="margin:0;color:inherit;font-size:17px">Auch ${n === 1 ? 'die andere Buchung' : `die ${n} anderen Buchungen`} „${esc(F.obj.note)}“ ändern</span></label>` : ''; }
    if (t.name === 'cat') $('#catLab').textContent = 'Kategorie';
    if (t.name === 'date') setSync(t.form);
    taxSync();
  }
  else if (t.form?.id === 'cancelF') briefSync();
  else if (t.form?.id === 'wayF') wayPreview();
  else if (t.form?.id === 'tripF') tripPreview();
});
const badBackup = () => { close(); toast('Diese Datei ist keine gültige Sicherung. Deine Daten sind unverändert.'); };
/* Das Passwort dieses Geräts bleibt. Nur wenn es noch keines gibt, gilt das der geladenen Datei weiter. */
async function loadBackup(raw, bk) {
  const pics = raw?.docs || {}; if (raw) delete raw.docs; const o = checkBackup(raw); await snap(true); close();
  for (const [id, d] of Object.entries(pics)) if (/^[a-z0-9]+$/i.test(id) && DOCTYPES.includes(d?.type)) { try { await docs.put(id, { type: d.type, buf: fromB64(d.d) }); } catch {} }
  change('Sicherung geladen', () => { bk = S.settings.bk || bk; S = o; S.settings.onboarded = true; if (bk) S.settings.bk = bk; else delete S.settings.bk; });
}
document.addEventListener('change', async e => {
  if (e.target.id === 'startDay') { const v = e.target.value; UI.ym = null; change('Gespeichert', () => { S.settings.payday = v === 'pay'; if (v !== 'pay') S.settings.startDay = +v; }); }
  if (e.target.id === 'lockAfter') { patchMeta({ after: +e.target.value }); toast('Gespeichert'); }
  if (LOCKED) return;
  if (e.target.id === 'stillStart') { const v = e.target.checked; S.settings.stillStart = v; save(); toast(v ? 'Ab jetzt sind die Beträge beim Öffnen verborgen' : 'Gespeichert'); }
  if (e.target.id === 'taxDone') { const v = e.target.checked, y = taxY(); UI.ty = y; change(v ? 'Als abgegeben markiert' : 'Wieder offen', () => { Y(y).done = v; }); }
  if (e.target.id === 'scan') { const l = [...e.target.files]; e.target.value = ''; if (l.length) scanFiles(l); }
  if (e.target.id === 'pick') { const l = [...e.target.files]; e.target.value = ''; if (l.length) docsPicked(l); }
  if (e.target.id === 'file') {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const raw = JSON.parse(await f.text()); if (isPacked(raw)) { PACK = raw; openSheet(); } else await loadBackup(raw); } catch { badBackup(); }
  }
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, amt = k => f[k].value.trim() ? parseAmount(f[k].value) : 0;
  if (f.id === 'entry') return submitEntry(f);
  if (SUBMITS[f.id]) return SUBMITS[f.id](f);
  if (f.id === 'balF') { const b = parseSigned(f.b.value); if (b === null) return showErr(f, 'Gib einen Betrag ein, zum Beispiel 1.240,50.'); const fix = !!f.fix?.checked; close(); return change('Kontostand gespeichert', () => setBalance(b, fix)); }
  if (f.id === 'budF') {
    const o = {}; for (const c of EXPENSE) if (f[c]) { const a = amt(c); if (a === null) return showErr(f, `Der Betrag bei ${CATS[c]} ist keine Zahl.`); if (a) o[c] = a; }
    const roll = f.roll.checked; close(); return change('Budgets gespeichert', () => { S.budgets = o; S.settings.roll = roll ? S.settings.roll || cur() : null; });
  }
  if (f.id === 'goalF') {
    const name = f.elements.name.value.trim(), target = amt('target'), start = /^0+([.,]0*)?$/.test(f.start.value.trim()) ? 0 : amt('start'), rate = /^0+([.,]0*)?$/.test(f.rate.value.trim()) ? 0 : amt('rate'), day = +f.day.value, id = F.goalId;
    if (!name || !target || start === null || rate === null) return showErr(f, !name ? 'Gib dem Ziel einen Namen.' : 'Prüfe die Beträge, zum Beispiel 1.500 oder 49,90.');
    close(); return change('Sparziel gespeichert', () => {
      let g = S.goals.find(g => g.id === id); if (g) Object.assign(g, { name, target, start }); else S.goals.push(g = { id: uid(), name, target, start });
      const r = S.rec.find(r => r.goal === g.id);
      if (!rate) S.rec = S.rec.filter(x => x !== r);
      else if (r) { Object.assign(r, { name, amount: -rate }); if (r.day !== day) { r.day = day; r.next = nextDay(day); } }
      else S.rec.push({ id: uid(), name, amount: -rate, cat: 'sparen', freq: 'm1', day, next: nextDay(day), goal: g.id });
    });
  }
  if (f.id === 'helloF') {
    const inc = amt('inc'), rent = amt('rent'), bal = f.bal.value.trim() ? parseSigned(f.bal.value) : undefined;
    if (inc === null || rent === null || bal === null) return showErr(f, 'Prüfe die Beträge, zum Beispiel 2.100 oder 649,90.');
    const T = today(), iD = +f.incDay.value, rD = +f.rentDay.value;
    S = freshState(); S.settings.onboarded = true;
    if (inc) S.settings.startDay = Math.min(iD, 28);
    /* Zahlungen, die im laufenden Monat schon waren, gehören dazu. Der Kontostand von heute enthält sie bereits. */
    const from = period(periodOf(T, startOf(S)), startOf(S)).from, first = day => { const d = onDay(from.slice(0, 7), day); return d >= from ? d : onDay(shiftMonth(from.slice(0, 7), 1), day); };
    if (inc) S.rec.push({ id: uid(), name: 'Gehalt', amount: inc, cat: 'gehalt', freq: 'm1', day: iD, next: first(iD) });
    if (rent) S.rec.push({ id: uid(), name: 'Miete', amount: -rent, cat: 'wohnen', freq: 'm1', day: rD, next: first(rD) });
    postDue(S, T, 1);
    if (bal !== undefined) {
      S.settings.balance = { amount: bal, date: T, ts: Date.now() };
      /* Wer mitten im Monat anfängt, hat schon Geld ausgegeben. Der Kontostand verrät, wie viel. */
      const s = summary(S, cur(), T), gone = s.free - (bal + s.incomeOpen - s.fixOpen);
      if (inc && gone > 0) S.tx.push({ id: uid(), date: T, amount: -gone, note: START, cat: 'sonst', c: 1 });
    }
    startCheck(); save(); navigator.storage?.persist?.(); render(); scrollTo(0, 0);
  }
});
/* Das Ereignis kommt verzögert. Ist inzwischen das nächste Blatt offen, bleibt dessen Zustand. */
D().addEventListener('close', () => { if (!D().open) { F = null; UI.ck = null; SC = null; } });
/* Beim Öffnen und beim Zurückkehren Zwischenstand merken und fällige Zahlungen eintragen. */
let lastDay = today();
function wake() { if (LOCKED) return; snap(); if (startCheck()) save(); if (S.settings.onboarded) { const n = postDue(S, today()); if (n) { save(); toast(n === 1 ? '1 fällige Zahlung eingetragen' : `${n} fällige Zahlungen eingetragen`); } if ((n || lastDay !== today()) && !D().open) render(); } lastDay = today(); }
/* Zweites Fenster auf demselben Gerät: Daten übernehmen. Wird dort die Sperre ein- oder ausgeschaltet, neu laden. */
addEventListener('storage', async e => {
  if (e.key === LOCKKEY && !e.newValue !== !(DEK || LOCKED)) return location.reload();
  if (e.key !== KEY || LOCKED || !e.newValue || !DEK === isSealed(e.newValue)) return;
  try { S = readState(DEK ? await openText(DEK, e.newValue) : e.newValue, e.newValue); render(); } catch {}
});
new ResizeObserver(() => { if (!LOCKED && S.settings.onboarded) drawAll(); }).observe($('main'));
function begin() { hideStart(); wake(); render(); if (!PREVIEW) sweepDocs(); }
if (LOCKED) { render(); if (!document.hidden) faceOpen(true); } else begin();
if (!PREVIEW) {
  snaps.keys().then(k => { HASSNAPS = !!k.length; if (HASSNAPS && !LOCKED && !S.settings.onboarded) render(); }).catch(() => {});
  try { window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().then(v => { FACEOK = v; }).catch(() => {}); } catch {}
}
if (!PREVIEW && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
