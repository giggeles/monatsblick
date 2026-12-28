/* Oberfläche. Alle Daten liegen nur in localStorage dieses Geräts, mit Sperre verschlüsselt (siehe schutz.js). */
const KEY = 'monatsblick.v1', PREVIEW = document.documentElement.hasAttribute('data-preview');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }), nf0 = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
/* HIDE: Beträge sind verborgen. Dann steht überall dieselbe Maske, damit auch die Länge nichts verrät. shy ist plain für Platzhalter. */
let HIDE = false; const MASK = '•••\u00a0€';
const eur = c => HIDE ? MASK : nf.format((c || 0) / 100).replace('-', '−'), eur0 = c => HIDE ? MASK : nf0.format(Math.round((c || 0) / 100) || 0).replace('-', '−');
const plain = c => (Math.abs(c) / 100).toFixed(2).replace('.', ','), shy = c => HIDE ? '•••' : plain(c).replace(/,00$/, '');
/* In einer Rechnung steht der Betrag ohne Eurozeichen, wie auf dem Papier. */
const nd = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), nd0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const zahl = c => HIDE ? '•••' : nd.format((c || 0) / 100).replace('-', '−'), zahl0 = c => HIDE ? '•••' : nd0.format(Math.round((c || 0) / 100) || 0).replace('-', '−');
const df = o => d => toDate(d).toLocaleDateString('de-DE', o);
const dShort = d => df({ day: 'numeric', month: 'short' })(d).replace(' ', '\u00a0'), dLong = df({ day: 'numeric', month: 'long', year: 'numeric' }), dDay = df({ weekday: 'long', day: 'numeric', month: 'long' });
const mName = ym => { const s = df({ month: 'long' })(ym + '-15'); return ym.slice(0, 4) === today().slice(0, 4) ? s : `${s} ${ym.slice(0, 4)}`; };
const today = () => iso(new Date());
const P = {
  retour: 'M9 6L4 11l5 5M4 11h10.500a4.500 4.500 0 0 1 0 9H11',
  wohnen: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', lebensmittel: 'M4 9h16l-2 11H6zM8 9l3-5M16 9l-3-5', essen: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 8h3zM17 11v10', mobil: 'M5 11l2-5h10l2 5M4 11h16v6H4zM7 17v2M17 17v2M7.5 14h.01M16.5 14h.01',
  shopping: 'M5 8h14l1 13H4zM9 11V7a3 3 0 0 1 6 0v4', freizeit: 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10', gesund: 'M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z', abos: 'M4 5h16v11H4zM9 20h6M11 8.5l3 2-3 2z',
  vers: 'M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z', netz: 'M8 3h8v18H8zM11 18h2', bildung: 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14', reisen: 'M5 8h14v12H5zM9 8V5h6v3M9 12v4M15 12v4',
  sonst: 'M6 12h.01M12 12h.01M18 12h.01', sparen: 'M12 3v11M8 10l4 4 4-4M4 16v4h16v-4', gehalt: 'M3 7h18v11H3zM12 10a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M6 12.500h.01M18 12.500h.01', einnahme: 'M12 21V10M8 14l4-4 4 4M4 8V4h16v4',
  tax: 'M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6', wealth: 'M4 10h16v10H4zM4 10l2-5h12l2 5M10 13.500h4', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7', check: 'M5 12l5 5 9-10', cube: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
  work: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M17 14c2 .5 4 2.500 4 6',
  move: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2', home: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', rec: 'M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5', stat: 'M5 20V11M12 20V4M19 20v-6', plus: 'M12 5v14M5 12h14',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', eyeoff: 'M4 9.500c2 3 4.700 4.500 8 4.500s6-1.500 8-4.500M12 14v3.500M7 13l-1.500 3M17 13l1.500 3',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', l: 'M15 5l-7 7 7 7', r: 'M9 5l7 7-7 7', dn: 'M5.500 9l6.500 6.500L18.500 9', weg: 'M9 5h12v14H9l-6-7zM12.500 9.500l5 5M17.500 9.500l-5 5', x: 'M6 6l12 12M18 6L6 18',
  up: 'M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M14 3v5h5M12 18v-6M9.500 14.500L12 12l2.500 2.500', down: 'M12 3v11M8 10l4 4 4-4M4 16v4h16v-4', upp: 'M12 19V5M6 11l6-6 6 6', trend: 'M4 17l5-5 4 3 7-8M15.500 7H20v4.500', flow: 'M4 6c8 0 8 4 16 4M4 12h16M4 18c8 0 8-4 16-4', split: 'M12 4v6M12 10l-6 6v4M12 10l6 6v4', lent: 'M9 14l-4-4 4-4M5 10h9a5 5 0 0 1 0 10h-3',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01', pie: 'M11 5a8 8 0 1 0 8 8h-8zM15 3.500a7 7 0 0 1 5.500 5.500H15z', help: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17M9.500 9.700a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .9-1 1.700M12 16.700h.01', bell: 'M6 17v-6a6 6 0 0 1 12 0v6l1.500 1h-15zM10 21h4', flag: 'M6 21V4h12l-3 4 3 4H6', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3v1.500M12 19.500V21M3 12h1.500M19.500 12H21M5.600 5.600l1 1M17.400 17.400l1 1M18.400 5.600l-1 1M6.600 17.400l-1 1',
  gift: 'M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9c-2-4-6-3-5 0M12 9c2-4 6-3 5 0', paw: 'M12 12c-3 0-5 3-5 5.500S9 20 12 20s5 0 5-2.500-2-5.500-5-5.500M6.500 11h.01M10 7h.01M14 7h.01M17.500 11h.01', sport: 'M3 10v4M6 8v8M6 12h12M18 8v8M21 10v4', music: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0'
};
/* Eigene Kategorien leihen sich ihr Symbol. Farbe trägt nur Bedeutung: rot für Achtung, grün für erledigt oder Geld da. */
const icon = k => P[k] ? k : S?.cats?.find(c => c.id === k)?.icon || 'sonst';
const tile = (k, f) => `<span class="tile${f === 'rot' ? ' warn' : f === 'gut' ? ' good' : ''}">${ic(k)}</span>`;
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[icon(k)]}"/></svg>`;
const ln = (d, c = 'ln') => `<path class="${c}" d="${d}"/>`, dot = (x, y, r = 5) => `<circle class="dot" cx="${x}" cy="${y}" r="${r}"/>`;
/* Zeichen der App: drei Posten, das Ergebnis und der doppelte Strich darunter. */
const logo = () => `<svg class="logo" viewBox="0 0 84 84" aria-hidden="true"><path d="M36 21h28M46 31.500h18M40 42h24" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="5" stroke-linecap="round"/><path d="M20 55.500h44M20 64h44" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/></svg>`;

LOCKED = !PREVIEW && !!lockMeta();
let S; const freshUI = () => ({ tab: 'home', ym: null, q: '', cat: '', kind: '' }); S = load(); let UI = freshUI(), undo = null, toastT;
function load() { let raw = null; try { raw = LOCKED ? null : localStorage.getItem(KEY); } catch {} return readState(raw); }
/* Unlesbare Daten werden beiseitegelegt, nie überschrieben. keep ist die Fassung, die dafür aufgehoben wird. */
function readState(raw, keep = raw) {
  useCats([]); try { if (raw) return checkBackup(JSON.parse(raw)); } catch { try { localStorage.setItem(KEY + '.defekt', keep); } catch {} }
  return PREVIEW ? demoState(iso(new Date())) : freshState();
}
function store(text) {
  try { localStorage.setItem(KEY, text); return true; }
  catch { if (!PREVIEW) toast('Speichern hat nicht geklappt. Prüfe den freien Speicher auf dem Handy.'); return false; }
}
/* Im Testbereich wird nichts gespeichert, siehe app-hilfe.js. */
let TEST = null;
const adopt = o => { S = o; useCats(S.cats); };
function save() {
  if (LOCKED || TEST) return false;
  S.settings.still = HIDE;
  if (DEK) { NEXT = JSON.stringify(S); WRITING ||= flush(); return true; }
  if (!PREVIEW && lockMeta()) { location.reload(); return false; }
  return store(JSON.stringify(S));
}
function change(msg, fn) {
  const before = JSON.stringify(S), had = reached();
  fn(); S.settings.changes++; if (typeof msg === 'function') msg = msg();
  postDue(S, today());
  undo = before;
  if (save() || PREVIEW || TEST) toast(msg, true);
  render(); cheer(had);
}
/* more: ein weiterer Knopf vor „Rückgängig“ */
function toast(msg, canUndo, more = '') {
  const t = $('#toast'); clearTimeout(toastT);
  /* Nach dem Eintragen steht das neue Ergebnis genau dort, wo die Meldung läge. Dann rückt nur „Rückgängig“ neben den Knopf. */
  t.classList.toggle('leise', !!canUndo && msg.startsWith('Gespeichert') && phone() && UI.tab === 'home' && seen($('main>.panel .hero .big')?.getBoundingClientRect()));
  t.innerHTML = `<span>${esc(msg)}</span>${more}${canUndo ? '<button data-a="undo">Rückgängig</button>' : ''}`;
  t.hidden = false; toastT = setTimeout(() => { t.hidden = true; }, 6000);
}
const cur = () => periodOf(today(), startOf(S)), ymNow = () => UI.ym || cur();

/* ---- Ansichten ---- */
function render() {
  beforeDraw(); const root = document.documentElement; root.classList.toggle('still', HIDE); root.dataset.ton = S.settings.ton;
  const on = !LOCKED && S.settings.onboarded; $('.kopf').hidden = $('.fuss').hidden = !on;
  $('main').innerHTML = on ? { home: vHome, year: vYear, list: vList, cal: vCal, rec: vRec, pay: vPay, wealth: vWealth, trades: vTrades, ana: vAna, goals: vGoals, calcs: vCalcs, tax: vTax, kap: vKap }[UI.tab]() : LOCKED ? vLock() : vHello();
  /* Alles unter der Rechnung bekommt eine eigene Spalte, sobald der Platz reicht (siehe app.css). */
  root.classList.toggle('app', on); $('main').dataset.tab = on ? UI.tab : '';
  if (on) { const p = $('main>.panel'), r = document.createElement('div'); r.className = 'rest'; while (p.nextSibling) r.append(p.nextSibling); $('main').append(r); drawNav(); drawAll(); afterDraw(); }
}
/* Die drei Bereiche oben. Der Strich gleitet zum gewählten. */
function drawNav() {
  const h = headBtns(), box = $('.kopf .hbtn'), ul = $('.tabs .ul'), top = areaOf(UI.tab); if (box.old !== h) { box.innerHTML = h; box.old = h; }
  $$('.kopf [data-a=tab]').forEach(b => b.dataset.v === top ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const b = $('.kopf [aria-current]'), x = b.offsetLeft, w = b.offsetWidth, x0 = parseFloat(ul.style.left), w0 = parseFloat(ul.style.width); if (x0 === x && w0 === w) return;
  Object.assign(ul.style, { left: `${x}px`, width: `${w}px` }); if (w0) MO.run(ul, [{ transform: `translateX(${x0 - x}px) scaleX(${w0 / w})` }, { transform: 'none' }], 420, { easing: MO.spring });
}
addEventListener('scroll', () => $('.kopf').classList.toggle('rutscht', scrollY > 6), { passive: true });
const demoBar = () => TEST ? '<div class="demo"><span>Testbereich, nichts wird gespeichert</span><button class="link" data-a="test-end">Beenden</button></div>' : S.settings.demo ? '<div class="demo"><span>Erfundene Beispieldaten</span><button class="link" data-a="clear-demo">Selbst starten</button></div>' : '';
/* Kopf einer Seite: zurück, Überschrift, blättern. Zurück gibt es überall außer auf den drei Seiten, die oben stehen. */
const backBtn = () => VIEWS[UI.tab] && !UI.way?.length ? '' : `<button class="ib back" data-a="back" aria-label="Zurück">${ic('l')}</button>`;
const steps = (a, what, lo, hi) => `<div class="steps"><button class="ib" data-a="${a}" data-v="-1" aria-label="${what} zurück" ${lo ? 'disabled' : ''}>${ic('l')}</button><button class="ib" data-a="${a}" data-v="1" aria-label="${what} vor" ${hi ? 'disabled' : ''}>${ic('r')}</button></div>`;
const pageHead = (t, more = '') => `${demoBar()}<header class="top">${backBtn()}<h1>${t}</h1>${more}</header>`;
function monthHead(t) {
  const p = period(ymNow(), startOf(S)), st = steps('month', 'Monat'), m = df({ month: 'long', year: 'numeric' })(ymNow() + '-15'), own = p.from.slice(8) !== '01' || p.to !== onDay(p.to.slice(0, 7), 31) ? `${dShort(p.from)} bis ${dShort(p.to)}` : '';
  return t ? `${pageHead(t)}<div class="mon"><p>${m}${own ? `, ${own}` : ''}</p>${st}</div>` : `${pageHead(m, st)}${own ? `<p class="sub">${own}</p>` : ''}`;
}

function homeHints() {
  const h = (id, t, txt, btns) => `<div class="hint"><div class="m">${t}<p>${txt}</p></div><div class="acts">${btns}<button class="link" data-a="dismiss" data-v="${esc(id)}">${btns ? 'Ausblenden' : 'Verstanden'}</button></div></div>`;
  const l = hints(S, today()).map(x => {
    if (x.type === 'minus') return h(x.id, tile('gehalt', 'rot'), `Am <b>${dShort(x.date)}</b> rutscht dein Konto voraussichtlich auf <b>${eur(x.b)}</b>.`, '');
    if (x.type === 'frist') return h(x.id, tile('home', 'rot'), `<b>${esc(x.r.name)}</b> kannst du nur noch bis <b>${dShort(x.date)}</b> kündigen.`, `<button class="do" data-a="cancel" data-v="${x.r.id}">Kündigung schreiben</button>`);
    if (x.type === 'abo') return h(x.id, tile('rec'), `<b>${esc(x.d.name)}</b> kommt ${FREQ[x.d.freq]} mit ${eur(Math.abs(x.d.amount))}. Künftig automatisch eintragen?`, `<button class="do" data-a="take-abo" data-v="${esc(x.d.key)}">Ja, automatisch</button>`);
    if (x.type === 'over') return h(x.id, tile('stat', 'rot'), `Budget für <b>${CATS[x.cat]}</b> um <b>${eur(x.by)}</b> überschritten.`, Object.keys(S.budgets).length > 1 ? '<button class="do" data-a="shift">Umschichten</button>' : '');
    return h(x.id, tile('stat', 'rot'), `Bei <b>${CATS[x.cat]}</b> landest du bis Monatsende bei etwa <b>${eur0(x.proj)}</b>. Dein Budget ist ${eur0(x.budget)}.`, '');
  });
  l.push(...bonusHints(h));
  const due = []; for (const x of taxHints()) (x.v ? due : l).push(h(x.id, tile(x.k, x.v && 'rot'), x.t, `<button class="do" data-a="${x.a}"${x.v ? ` data-v="${x.v}"` : ''}>${x.b}</button>`));
  if (!S.settings.demo && !PREVIEW && !TEST && !S.dismissed[NEWSID]) l.unshift(h(NEWSID, tile('gift'), 'Neu: Rücksendungen hängen am Kauf, und der Kontoauszug ist schneller geprüft.', '<button class="do" data-a="news">Ansehen</button>'));
  const pay = payRec(S); if (pay && S.settings.payday === null && typeof startOf(S) === 'number') l.push(h('zahltag', tile('gehalt'), `Dein Gehalt kommt am ${pay.day}. Soll dein Monat dann beginnen? „Noch frei“ reicht so genau bis zum nächsten Gehalt.`, '<button class="do" data-a="payday">Ja, umstellen</button>'));
  const st = S.settings, old = staleAssets(S, today()), oid = 'werte:' + today().slice(0, 7);
  if (old.length && !S.dismissed[oid]) l.push(h(oid, tile('wealth'), `${old.length === 1 ? `Der Wert von <b>${esc(old[0].name)}</b> ist` : `<b>${old.length} Werte</b> in deinem Vermögen sind`} älter als einen Monat.`, '<button class="do" data-a="asset-all">Aktualisieren</button>'));
  if (!st.demo && !PREVIEW && !TEST && st.changes >= 15 && (!st.lastBackup || daysBetween(st.lastBackup, today()) >= 14)) l.unshift(`<div class="hint"><div class="m">${tile('sparen')}<p>Deine Daten liegen nur auf diesem Gerät. Sichere sie jetzt einmal.</p></div><div class="acts"><button class="do" data-a="export">Sicherung speichern</button></div></div>`);
  if (!st.imp && !st.demo && !S.dismissed.auszug && S.tx.some(isFree)) l.push(h('auszug', tile('up'), 'Dein Kontoauszug lässt sich als PDF, CSV oder Foto einlesen. Dann musst du kaum noch tippen.', '<button class="do" data-a="scan">Einlesen</button>'));
  if (!st.demo && !PREVIEW && !TEST && !DEK && !S.dismissed.sperre) l.push(h('sperre', tile('lock'), 'Schütze deine Zahlen mit einem Code. Dann sind sie auf diesem Gerät verschlüsselt.', '<button class="do" data-a="lock-set">Code festlegen</button>'));
  /* Eine Steuerfrist, die bald abläuft, steht vor allem anderen. */
  return [...due, ...l];
}
function budgetBlock(s) {
  const l = budgetsOf(S, ymNow(), today());
  if (!l.length) return s.current && S.tx.filter(isFree).length >= 8 ? sec('Budgets', '<p class="sub">Ein Budget sagt dir früh, wenn es in einer Kategorie eng wird.</p><button class="btn sec" data-a="budgets">Budgets festlegen</button>') : '';
  return sec('Budgets', `${l.map(b => { const o = b.left < 0;
    return `<button class="bud" data-a="catsheet" data-v="${b.c}" data-m="${ymNow()}"><div class="l"><b>${esc(CATS[b.c])}</b><span class="${o ? 'neg' : ''}">${o ? `${eur0(-b.left)} drüber` : `${eur0(b.left)} übrig`}</span></div><div class="bar"><i style="${o ? '--c:var(--bad);' : ''}width:${b.total ? Math.min(100, b.used / b.total * 100).toFixed(1) : 100}%"></i>${s.current ? `<u style="left:${(b.time * 100).toFixed(1)}%"></u>` : ''}</div><small class="sub">${eur0(b.used)} von ${eur0(b.total)}${b.carry ? `, ${eur0(Math.abs(b.carry))} ${b.carry > 0 ? 'mitgenommen' : 'abgezogen'}` : ''}${b.shift ? `, ${eur0(Math.abs(b.shift))} umgeschichtet` : ''}</small></button>`; }).join('')}${s.current ? '<p class="sub">Der Strich steht auf heute.</p>' : ''}`, `<div class="pair">${l.length > 1 && s.current ? '<button class="link" data-a="shift">Umschichten</button>' : ''}<button class="link" data-a="budgets">Ändern</button></div>`);
}
const goalRow = g => { const i = goalInfo(S, g, today()); return `<button class="bud" data-a="goal" data-v="${g.id}"><div class="l"><b>${esc(g.name)}</b><span>${eur0(i.saved)}<small>${pct(Math.max(0, i.saved), g.target)}</small></span></div><div class="bar"><i style="${i.saved >= g.target ? '--c:var(--good);' : ''}width:${Math.max(.6, Math.min(100, i.saved / g.target * 100)).toFixed(1)}%"></i></div><small class="sub">${i.saved >= g.target ? 'Geschafft' : `Ziel ${eur0(g.target)}${i.done ? `, fertig im ${df({ month: 'long', year: 'numeric' })(i.done)}` : ', noch ohne feste Rate'}`}</small></button>`; };
const goalBlock = () => S.goals.length ? sec('Sparziele', S.goals.map(goalRow).join(''), '<button class="link" data-a="tab" data-v="goals">Alle Ziele</button>') : '';
function drawLine() {
  const svg = $('#line'), f = svg && forecast(S, today()); if (!f) return;
  const back = balanceLine(S, today()), w = svg.clientWidth, h = 180, n = 42, m = back.length ? daysBetween(back[0].d, today()) : 0, all = m + n, vals = [...f.pts.map(p => p.b), ...back.map(p => p.v)], hi = Math.max(...vals, 0), lo = Math.min(...vals, 0), sp = hi - lo || 1;
  const x = d => 4 + (daysBetween(today(), d) + m) / all * (w - 8), y = v => 22 + (hi - v) / sp * (h - 54);
  let path = '', prev; for (const p of f.pts) { path += prev ? `H${x(p.date)}V${y(p.b)}` : `M${x(p.date)} ${y(p.b)}`; prev = p; } path += `H${w - 4}`;
  const past = back.length ? `M${back.map(p => `${x(p.d).toFixed(1)} ${y(p.v).toFixed(1)}`).join('L')}L${x(today())} ${y(f.pts[0].b)}` : '', tx = x(today());
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path class="gr" d="M0 ${y(0)}H${w}"/>${m ? `<path class="gr" d="M${tx} 14V${h - 24}"/>` : ''}${past ? ln(past) : ''}${ln(path, m ? 'cmp own' : 'ln')}${dot(x(f.low.date), y(f.low.b))}<g id="cross" visibility="hidden"><path stroke="var(--ink)" d="M0 14V${h - 24}"/><circle r="5" fill="var(--ink)" stroke="var(--card)" stroke-width="2"/></g>${m ? `<text x="4" y="${h - 6}">${df({ month: 'short', year: '2-digit' })(back[0].d)}</text>` : ''}<text x="${tx < 60 ? 4 : tx}" y="${h - 6}" text-anchor="${tx < 60 ? 'start' : 'middle'}">heute</text><text x="${w - 4}" y="${h - 6}" text-anchor="end">${dShort(f.end)}</text>`;
  svg.onpointermove = svg.onpointerdown = e => {
    const d = Math.max(-m, Math.min(n, Math.round((e.clientX - svg.getBoundingClientRect().left - 4) / (w - 8) * all) - m)), date = addDays(today(), d), p = d < 0 ? null : f.pts.filter(p => p.date <= date).pop(), v = p ? p.b : back.filter(p => p.d <= date).pop().v, g = $('#cross');
    g.setAttribute('visibility', 'visible'); g.setAttribute('transform', `translate(${x(date)} 0)`); $('circle', g).setAttribute('cy', y(v));
    $('#lineTxt').textContent = `${dShort(date)}: ${eur(v)}${p && p.date === date && p.n ? `, ${p.n}` : ''}`;
  };
}
const broken = () => { try { return !PREVIEW && !!localStorage.getItem(KEY + '.defekt'); } catch { return false; } };
const isIOS = /iPhone|iPad/.test(navigator.userAgent), installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
function vHello() {
  /* Auf dem iPhone hat die App auf dem Home-Bildschirm einen anderen Speicher als Safari. Deshalb erst installieren, dann eintragen. */
  if (isIOS && !installed && !UI.skip && !PREVIEW) return `<div class="hello">${panel(`${logo()}<h1>Leg die App zuerst auf deinen Home-Bildschirm.</h1><p>Dann läuft sie im Vollbild und ohne Internet, und deine Daten bleiben erhalten.</p>`)}<section><ol><li>Tippe in Safari auf <b>Teilen</b>. Je nach iOS-Version steckt das hinter den drei Punkten.</li><li>Wähle <b>Zum Home-Bildschirm</b>.</li><li>Öffne die App über das neue Symbol und trag dort alles ein.</li></ol><p class="sub">Einträge aus Safari erscheinen später nicht in der App auf dem Home-Bildschirm.</p><button class="btn sec" data-a="skip">Nur im Browser ausprobieren</button></section></div>`;
  return `<div class="hello">${panel(`${logo()}<h1>Sieh sofort, was du noch ausgeben kannst.</h1><p>Trag ein, was du weißt. Den Rest kannst du später ergänzen. Alles bleibt auf diesem Gerät.</p>`)}
  ${broken() ? `<section><p><b>Deine Einträge ließen sich nicht lesen.</b> Gelöscht ist nichts, die App hat sie beiseitegelegt. ${HASSNAPS ? 'Hol unten einen früheren Stand zurück.' : 'Lade unten deine letzte Sicherung.'}</p></section>` : ''}
  <section><form id="helloF"><label><span>Kontostand heute</span><input name="bal" inputmode="decimal" placeholder="z. B. 1.240,50"></label>
  <div class="two"><label><span>Gehalt, netto</span><input name="inc" inputmode="decimal" placeholder="z. B. 2.100"></label><label><span>Kommt am</span><select name="incDay">${dayOpts(1)}</select></label></div>
  <div class="two"><label><span>Miete</span><input name="rent" inputmode="decimal" placeholder="z. B. 650"></label><label><span>Geht ab am</span><select name="rentDay">${dayOpts(1)}</select></label></div>
  <p class="err" role="alert" hidden></p><button class="btn">Loslegen</button></form></section>
  <section><button class="btn sec" data-a="demo">Mit Beispieldaten ansehen</button><button class="btn sec" data-a="import">Sicherung laden</button>${HASSNAPS ? '<button class="btn sec" data-a="snaps">Früheren Stand zurückholen</button>' : ''}</section></div>`;
}
const dayOpts = (v, max = 31) => Array.from({ length: max }, (_, i) => `<option value="${i + 1}" ${i + 1 === v ? 'selected' : ''}>${i + 1}.</option>`).join('');

/* ---- Eingabeblätter ---- */
const D = () => $('#sheet');
/* head: Umschalter an der Stelle des Titels. Den Titel liest dann nur noch die Sprachausgabe. ohneX: head bringt seinen Knopf zum Schließen selbst mit. */
function sheet(title, html, head = '', ohneX = false) {
  const d = D(), was = d.open, h = was ? d.offsetHeight : 0, name = () => $$('.top h1,.body>h2:first-of-type', d).map(e => e.textContent).join('|'), t0 = was ? name() : '';
  d.innerHTML = `<div class="body"><header class="top">${head ? `<h1 class="vh">${title}</h1>${head}` : `<h1>${title}</h1>`}${ohneX ? '' : `<button type="button" class="ib" data-a="close" aria-label="Schließen">${ic('x')}</button>`}</header>${html}</div>`;
  if (!was) { d.showModal(); d.focus({ preventScroll: true }); } d.scrollTop = 0;
  if (was) { if (t0 !== name()) swapped(h, MO.src?.closest('.back')); } else if (MO.quit) { const q = MO.quit; MO.ghost.remove(); MO.ghost = null; swapped(q); } else grown();
}
const close = () => { F = null; if (D().open) { leaving(); D().close(); } };
/* Selbst geschlossen: Ein schon getippter Betrag ist nicht verloren. */
function dropSheet() { const d = draftOf(); close(); if (d) { UI.draft = d; toast('Nicht gespeichert', false, '<button data-a="again">Weiter eintragen</button>'); } }
const showErr = (f, t) => { const p = $('.err', f), d = p.closest('details'); if (d) d.open = true; p.textContent = t; p.hidden = false; p.scrollIntoView({ block: 'nearest' }); };

function budgetSheet() {
  const av = averages(S, cur(), today()), any = Object.values(av.cats).some(v => v > 500);
  sheet('Budgets im Monat', `<form id="budF" style="padding:0"><p class="sub">Leer heißt: kein Budget.${any ? ' Grau steht dein Durchschnitt der letzten Monate.' : ''}</p>${any ? '<button type="button" class="btn sec" data-a="bud-fill">Durchschnitt übernehmen</button>' : ''}
  ${EXPENSE.filter(c => c !== 'sparen').map(c => `<label class="two mid"><span class="t">${esc(CATS[c])}</span><input class="amt" name="${c}" inputmode="decimal" autocomplete="off" value="${S.budgets[c] ? plain(S.budgets[c]).replace(',00', '') : ''}" ${av.cats[c] > 500 ? `data-avg="${Math.round(av.cats[c] / 1000) * 10}" placeholder="${shy(Math.round(av.cats[c] / 1000) * 1000)}"` : ''}></label>`).join('')}<label class="chk gap"><input type="checkbox" name="roll" ${S.settings.roll ? 'checked' : ''}><span class="t">Rest in den nächsten Monat mitnehmen</span></label><p class="sub">Was übrig bleibt, kommt dazu. Was zu viel war, wird abgezogen.${S.settings.roll ? ` Gezählt wird seit ${mName(S.settings.roll)}.` : ''}</p><p class="err" role="alert" hidden></p><button class="btn">Speichern</button></form>`);
}
const goalAccs = () => S.assets.filter(a => !a.gone && ['tag', 'depot', 'krypto', 'giro', 'bar'].includes(a.kind));
function goalSheet(id) {
  const g = S.goals.find(g => g.id === id), i = g && goalInfo(S, g, today()); F = { goalId: id };
  sheet(g ? esc(g.name) : 'Sparziel anlegen', `<form id="goalF" style="padding:0">${g ? `<p class="sub">${eur(i.saved)} gespart, es fehlen ${eur(Math.max(0, g.target - i.saved))}.</p><button type="button" class="btn sec" data-a="goal-pay">Extra einzahlen</button>` : ''}
  <label><span>Wofür sparst du?</span><input name="name" maxlength="60" value="${esc(g?.name)}" placeholder="z. B. Urlaub"></label>
  <div class="two"><label><span>Ziel in €</span><input class="amt" name="target" inputmode="decimal" value="${g ? plain(g.target) : ''}"></label><label id="goalS" ${g?.acc ? 'hidden' : ''}><span>Schon da in €</span><input class="amt" name="start" inputmode="decimal" value="${g ? plain(g.start) : ''}" placeholder="0"></label></div>
  ${goalAccs().length ? `<label><span>Wo liegt das Geld?</span><select name="gacc"><option value="">auf dem Girokonto oder verteilt</option>${goalAccs().map(a => `<option value="${a.id}" ${a.id === g?.acc ? 'selected' : ''}>${esc(a.name)}, ganzer Stand zählt</option>`).join('')}</select></label>` : ''}
  <div class="two"><label><span>Rate im Monat in €</span><input class="amt" name="rate" inputmode="decimal" value="${i?.rate ? plain(i.rate) : ''}" placeholder="keine"></label><label><span>Am</span><select name="day">${dayOpts(i?.rec?.day || 1)}</select></label></div>
  <p class="sub" style="margin-top:8px">Die Rate trägt die App jeden Monat selbst ein. Überwiesen wird dabei nichts, das machst du bei deiner Bank.</p><p class="err" role="alert" hidden></p><button class="btn">Speichern</button>${g ? '<button type="button" class="btn del" data-a="goal-del">Ziel löschen</button>' : ''}</form>`);
}
const nextDay = day => { const T = today(), d = onDay(T.slice(0, 7), day); return d > T ? d : onDay(shiftMonth(T.slice(0, 7), 1), day); };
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
/* Eine Seite öffnen. o setzt den Filter dort, alles andere daran wird zurückgesetzt. oben: kein Weg zurück nötig. */
function goTo(v, o = {}, oben = false, dir = 1) {
  if (oben) UI.way = []; else if (v !== UI.tab) (UI.way ||= []).push({ tab: UI.tab, ym: UI.ym, cat: UI.cat, kind: UI.kind, q: UI.q, y: scrollY });
  if (UI.way?.length > 12) UI.way.shift(); MO.dir = v === UI.tab ? 0 : oben && dir > 0 ? Math.sign(order(v) - order(UI.tab)) : dir;
  delete UI.acc; Object.assign(UI, { tab: v, cat: '', kind: '', q: '', sel: null }, o); render(); scrollTo(0, 0);
}
const A = {
  tab: (v, b) => { const oben = !b || !!b.closest('.kopf'); if (v === 'home' && oben) UI.ym = null; UI.all = UI.allcats = 0; goTo(v, {}, oben); },
  back: () => { const w = UI.way?.pop(); UI.sel = null; MO.dir = -1; if (w) { const { y, ...o } = w; delete UI.acc; Object.assign(UI, o); render(); scrollTo(0, y); } else goTo(areaOf(UI.tab), {}, true, -1); },
  month: v => { UI.ym = shiftMonth(ymNow(), +v); UI.sel = null; render(); },
  drill: v => goTo('list', { kind: v }), cat: v => goTo('list', { cat: v }),
  close: dropSheet, balance: balanceSheet, budgets: budgetSheet, goal: v => goalSheet(v),
  'edit-tx': v => { const t = S.tx.find(t => t.id === v); entry({ mode: 'tx', obj: { ...t }, note: t.note, amount: t.amount, cat: t.cat, date: t.date, inc: INCOME.includes(t.cat), goal: t.goal, touched: { cat: 1 } }); },
  'edit-rec': v => { const r = S.rec.find(r => r.id === v); if (r.goal) return goalSheet(r.goal); entry({ mode: 'rec', obj: { ...r }, note: r.name, amount: r.amount, cat: r.cat, date: r.next, freq: r.freq, inc: INCOME.includes(r.cat), touched: { cat: 1 } }); },
  'new-rec': v => { const [n, c] = v.split('|'); entry({ mode: 'rec', note: n, cat: c, inc: INCOME.includes(c), freq: 'm1', touched: c ? { cat: 1 } : {} }); (n ? $('#entry').amount : $('#entry').note).focus(); },
  del: () => { const { mode, obj } = F, back0 = UI.ck; close(); change('Gelöscht', () => { if (mode === 'rec') { S.rec = S.rec.filter(r => r.id !== obj.id); } else if (mode === 'extra') S.tax.extra = S.tax.extra.filter(t => t.id !== obj.id); else S.tx = S.tx.filter(t => t.id !== obj.id); }); backToCheck(back0); },
  stop: () => { const id = F.obj.id; close(); change('Beendet, ab morgen wird nichts mehr eingetragen', () => { S.rec.find(r => r.id === id).until = today(); }); },
  resume: () => { const id = F.obj.id; close(); change('Läuft weiter', () => { const r = S.rec.find(r => r.id === id); r.until = null; while (r.next <= today()) r.next = advance(r.next, r.freq, r.day); }); },
  undo: () => { if (!undo) return; adopt(JSON.parse(undo)); undo = null; save(); $('#toast').hidden = true; render(); },
  dismiss: v => change('Ausgeblendet', () => { S.dismissed[v] = 1; }),
  'take-abo': v => { const d = detect(S).find(d => d.key === v); if (d) change(`${d.name} läuft jetzt automatisch`, () => { const id = uid(); S.rec.push({ id, name: d.name, amount: d.amount, cat: d.cat, freq: d.freq, day: d.day, next: d.next }); S.tx.forEach(t => { if (d.ids.includes(t.id)) t.rid = id; }); }); },
  'bud-fill': () => $$('#budF input').forEach(i => { if (!i.value && i.dataset.avg) i.value = i.dataset.avg; }),
  'goal-pay': () => { const g = S.goals.find(g => g.id === F.goalId); entry({ goal: g.id, note: g.name }); $('#entry').amount.focus(); },
  'goal-del': () => { const id = F.goalId; close(); change('Sparziel gelöscht', () => { S.goals = S.goals.filter(g => g.id !== id); S.rec = S.rec.filter(r => r.goal !== id); S.tx.forEach(t => { if (t.goal === id) delete t.goal; }); }); },
  'goal-stop': v => { close(); change('Rate beendet', () => { S.rec = S.rec.filter(r => r.goal !== v); }); },
  demo: () => { adopt(demoState(today())); save(); render(); scrollTo(0, 0); },
  'clear-demo': () => { adopt(freshState()); undo = null; UI = freshUI(); save(); render(); },
  skip: () => { UI.skip = 1; render(); },
  wipe: (v, b) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich alles löschen?'; return; } close(); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.defekt'); localStorage.removeItem(LOCKKEY); } catch {} LOCKED = false; DEK = NEXT = DRAFT = null; HASSNAPS = false; SNAPDAY = ''; docs.wipe().catch(() => {}); snaps.wipe().catch(() => {}); A['clear-demo'](); toast('Alle Daten gelöscht'); },
  import: () => { hold(); $('#file').click(); },
  'give-now': async () => { const f = READY; READY = null; close(); if (f && await give(f.name, f, f.type)) { if (f.name.startsWith('finanzen-sicherung')) { S.settings.lastBackup = today(); S.settings.changes = 0; save(); render(); } toast('Gespeichert'); } },
  export: async () => { if (!S.settings.bk) return passSheet(); const t = today(), pics = {}, { bk, ...rest } = S.settings; for (const { id } of docRefs(S)) { try { const d = await docs.get(id); if (d) pics[id] = { type: d.type, d: await toB64(d.buf) }; } catch {} }
    if (await give(`finanzen-sicherung-${t}.json`, await packBackup(bk, JSON.stringify({ ...S, settings: { ...rest, lastBackup: t, changes: 0 }, docs: pics })), 'application/json')) { S.settings.lastBackup = t; S.settings.changes = 0; save(); close(); render(); toast('Sicherung erstellt'); } },
  csv: () => { const q = s => '"' + String(s).replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""') + '"'; give(`finanzen-${today()}.csv`, '\ufeffDatum;Betrag;Text;Kategorie;Konto\r\n' + [...S.tx, ...S.moves.flatMap(m => [{ ...m, amount: -m.amount, acc: m.from }, { ...m, acc: m.to }])].sort((a, b) => a.date < b.date ? -1 : 1).map(t => [t.date.split('-').reverse().join('.'), (t.amount < 0 ? '-' : '') + plain(t.amount), q(t.note), q(CATS[t.cat] || 'Umbuchung'), q(accName(t.acc))].join(';')).join('\r\n'), 'text/csv'); },
  ...A_START, ...A_LISTEN, ...A_EINTRAG, ...A_TAX, ...A_SONDER, ...A_WEALTH, ...A_DEPOT, ...A_LOCK, ...A_EINBLICK, ...A_LESEN, ...A_KONTEN, ...A_HILFE, ...A_TAG,
  payday: () => change('Dein Monat beginnt jetzt mit dem Gehalt', () => { UI.ym = null; S.settings.payday = true; })
};
const SUBMITS = { ...SUB_START, ...SUB_LISTEN, ...SUB_EINTRAG, ...SUB_TAX, ...SUB_WEALTH, ...SUB_DEPOT, ...SUB_LOCK, ...SUB_EINBLICK, ...SUB_LESEN, ...SUB_KONTEN };
document.addEventListener('click', e => {
  if (e.target.id === 'tap') return; if (e.target === D()) return A.close();
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (TEST && NOTEST.has(b.dataset.a)) return toast('Im Testbereich geht das nicht. Beende ihn zuerst.');
  const slide = pill(b); MO.src = b; try { A[b.dataset.a](b.dataset.v, b); } finally { MO.src = null; } slide?.();
});
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'tap') return;
  if (t.form?.id === 'lockF') { const c = lockMeta()?.code; if (c?.num && t.value.length === c.n) t.form.requestSubmit(); }
  else if (lesenInput(t) || depotInput(t)) return;
  else if (t.id === 'search') { UI.q = t.value; $('#res').innerHTML = listHtml(); }
  else if (t.dataset.sel) { UI.sel[t.checked ? 'add' : 'delete'](t.dataset.sel); const n = UI.sel.size, b = $('.selbar'); $('b', b).textContent = n === 1 ? '1 ausgewählt' : `${n} ausgewählt`; $('[data-a=sel-edit]', b).disabled = !n; }
  else if (t.dataset.card) { UI.cards = t.checked ? [...UI.cards, t.dataset.card] : UI.cards.filter(k => k !== t.dataset.card); cardsSheet(); }
  else if (t.form?.id === 'entry') entryInput(t);
  else if (t.form?.id === 'buyF') { if (t.name === 'amount') buyDraw(); }
  else if (t.form?.id === 'cancelF') briefSync();
  else if (t.name === 'gacc') $('#goalS').hidden = !!t.value;
  else if (t.form?.id === 'wayF') wayPreview();
  else if (t.form?.id === 'tripF') tripPreview();
});
const badBackup = () => { close(); toast('Diese Datei ist keine gültige Sicherung. Deine Daten sind unverändert.'); };
/* Das Passwort dieses Geräts bleibt. Nur wenn es noch keines gibt, gilt das der geladenen Datei weiter. */
async function loadBackup(raw, bk) {
  const pics = raw?.docs || {}; if (raw) delete raw.docs; const o = checkBackup(raw); await snap(true); close();
  for (const [id, d] of Object.entries(pics)) if (/^[a-z0-9]+$/i.test(id) && DOCTYPES.includes(d?.type)) { try { await docs.put(id, { type: d.type, buf: fromB64(d.d) }); } catch {} }
  change('Sicherung geladen', () => { bk = S.settings.bk || bk; adopt(o); S.settings.onboarded = true; if (bk) S.settings.bk = bk; else delete S.settings.bk; });
}
document.addEventListener('change', async e => {
  if (e.target.name === 'note' && e.target.form?.id === 'entry') { const f = e.target.form; settle(() => { if (D().open && $('#entry') === f) quickSync(true); }); }
  if (e.target.id === 'fCat') { UI.cat = e.target.value; keepY(render); }
  if (e.target.id === 'fAcc') { if (e.target.value === '-') delete UI.acc; else UI.acc = e.target.value; keepY(render); }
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
    const name = f.elements.name.value.trim(), target = amt('target'), start = /^0+([.,]0*)?$/.test(f.start.value.trim()) ? 0 : amt('start'), rate = /^0+([.,]0*)?$/.test(f.rate.value.trim()) ? 0 : amt('rate'), day = +f.day.value, id = F.goalId, acc = f.gacc?.value || null;
    if (!name || !target || start === null || rate === null) return showErr(f, !name ? 'Gib dem Ziel einen Namen.' : 'Prüfe die Beträge, zum Beispiel 1.500 oder 49,90.');
    close(); return change('Sparziel gespeichert', () => {
      let g = S.goals.find(g => g.id === id); if (g) Object.assign(g, { name, target, start }); else S.goals.push(g = { id: uid(), name, target, start }); if (acc) g.acc = acc; else delete g.acc;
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
    adopt(freshState()); S.settings.onboarded = true; S.dismissed[NEWSID] = 1;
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
/* Taste Esc oder die Zurück-Geste: genau wie der Knopf. */
D().addEventListener('cancel', e => { if (e.target === D()) { e.preventDefault(); A.close(); } });
/* Das Ereignis kommt verzögert. Ist inzwischen das nächste Blatt offen, bleibt dessen Zustand. */
D().addEventListener('close', () => { if (!D().open) { F = null; UI.ck = null; SC = null; } });
/* Sagt, was von selbst dazukam, statt nur eine Anzahl zu nennen. */
const dueText = (l, n) => l.length === 1 ? `Eingetragen: ${l[0].note}, ${eur(l[0].amount)}` : l.length ? `Eingetragen: ${l.slice(0, 3).map(t => t.note).join(', ')}${l.length > 3 ? ` und ${l.length - 3} weitere` : ''}` : `${n} fällige Zahlungen geprüft`;
/* Beim Öffnen und beim Zurückkehren Zwischenstand merken und fällige Zahlungen eintragen. */
let lastDay = today();
function wake() { if (LOCKED) return; snap(); if (startCheck()) save(); if (S.settings.onboarded) { const k = S.tx.length, had = reached(), n = postDue(S, today()); if (n) { save(); toast(dueText(S.tx.slice(k), n)); } if ((n || lastDay !== today()) && !D().open) render(); if (n) cheer(had); } lastDay = today(); }
/* Zweites Fenster auf demselben Gerät: Daten übernehmen. Wird dort die Sperre ein- oder ausgeschaltet, neu laden. */
addEventListener('storage', async e => {
  if (e.key === LOCKKEY && !e.newValue !== !(DEK || LOCKED)) return location.reload();
  if (e.key !== KEY || LOCKED || !e.newValue || !DEK === isSealed(e.newValue)) return;
  try { const text = DEK ? await openText(DEK, e.newValue) : e.newValue; if (TEST) { TEST = text; return; } S = readState(text, e.newValue); render(); } catch {}
});
new ResizeObserver(() => { if (!LOCKED && S.settings.onboarded) { drawNav(); drawAll(); } }).observe($('main'));
document.fonts?.ready.then(() => { if (!$('.kopf').hidden) drawNav(); });
function begin() { hideStart(); wake(); render(); if (!PREVIEW) sweepDocs(); }
if (LOCKED) { render(); if (!document.hidden) faceOpen(true); } else begin();
if (!PREVIEW) {
  snaps.keys().then(k => { HASSNAPS = !!k.length; if (HASSNAPS && !LOCKED && !S.settings.onboarded) render(); }).catch(() => {});
  try { window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().then(v => { FACEOK = v; }).catch(() => {}); } catch {}
}
if (!PREVIEW && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
