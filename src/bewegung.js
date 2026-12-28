/* Bewegung: Antwort auf eine Handlung. Sie zeigt, wohin ein Betrag geht, was sich dadurch ändert und woher ein Blatt kommt.
   Regel: Die App ist immer schon fertig gezeichnet, bevor sich etwas bewegt. Kein Tipp wartet auf eine Animation, und nichts wird erst durch sie sichtbar.
   Gefeiert wird nur, was wirklich geschafft ist: ein Sparziel, ein Monat mit Rest, eine lange Strichliste.
   Wer am iPhone „Bewegung reduzieren“ einschaltet, bekommt keine Bewegung. */
/* Federnde Übergänge. soft kommt ohne Nachschwingen an, spring schwingt einmal über. Ältere Browser bekommen eine einfache Kurve. */
const feder = (d, w) => { const l = []; for (let i = 0; i <= 28; i++) { const t = i / 28, e = Math.exp(-d * t); l.push((1 - e * (Math.cos(w * t) + d / w * Math.sin(w * t))).toFixed(4)); } l[28] = '1'; return `linear(${l.join(',')})`; };
const LIN = !!window.CSS?.supports?.('transition-timing-function', 'linear(0,1)');
const MO = {
  calm: matchMedia('(prefers-reduced-motion: reduce)'), ease: 'cubic-bezier(.22,.8,.24,1)', soft: LIN ? feder(8, 3) : 'cubic-bezier(.16,1,.3,1)', spring: LIN ? feder(6.5, 9) : 'cubic-bezier(.3,1.5,.5,1)',
  src: null, from: null, aim: null, goal: null, ghost: null, before: null, hits: -1e9, quit: 0, last: null, say: null, dir: 0,
  on() { return !this.calm.matches && !document.hidden && !LOCKED && !!Element.prototype.animate; },
  run(el, frames, ms = 300, o = {}) { if (!el || !this.on()) return null; try { return el.animate(frames, { duration: ms, easing: this.ease, fill: 'backwards', ...o }); } catch { return null; } }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), phone = () => innerWidth <= 560;

/* ---- Zahlen: Nur die Ziffern, die sich ändern, rollen weiter. Mehr rollt nach oben, weniger nach unten. ---- */
const numOf = t => +t.replace(/[^\d−,]/g, '').replace('−', '-').replace(',', '.') || 0;
function roll(el, old, wait = 0, ms = 460) {
  const to = el.textContent; if (!MO.on() || old === to || to.length > 18 || !/\d/.test(old) || !/\d/.test(to) || el.children.length) return;
  const up = numOf(to) > numOf(old), a = [...old], b = [...to]; let k = 0;
  el.innerHTML = b.map((c, i) => { const o = a[a.length - b.length + i] ?? ''; return o === c ? esc(c) : `<i class="z"><i data-o="${esc(o)}">${esc(c)}</i></i>`; }).join('');
  el.classList.add(up ? 'zu' : 'ab'); const l = $$('.z>i', el).reverse(), end = () => { if (el.isConnected && el.textContent === to) el.textContent = to; el.classList.remove('zu', 'ab'); };
  const runs = l.map(i => MO.run(i, [{ transform: `translateY(${up ? 100 : -100}%)` }, { transform: 'none' }], ms, { delay: wait + 34 * k++, easing: MO.soft })); if (runs.at(-1)) runs.at(-1).onfinish = end; else end();
}
/* Der doppelte Strich unter dem Ergebnis wird gezogen, sobald die Zahl steht. */
const strike = (box, wait = 0) => $$('.dl i', box).forEach((e, i) => MO.run(e, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 380, { delay: wait + 110 * i, easing: 'cubic-bezier(.5,0,.1,1)' }));

/* ---- Ansicht: Zustand merken, neu zeichnen, vom alten zum neuen Zustand laufen ---- */
/* Jede Zeile, jeder Balken und jede Zahl hat einen Namen, unter dem sie auch nach dem Neuzeichnen wiederzufinden ist. */
function things() {
  const n = {}, out = [], put = (k, el, o) => { n[k] = (n[k] || 0) + 1; out.push({ k: `${k}#${n[k]}`, el, ...o }); }, P0 = 'main>.panel ';
  put('gross', $(P0 + '.hero .big'), { num: 1, big: 1 }); for (const k of ['.hero', '.say', '.tally']) put('o|' + k, $(P0 + k), {});
  for (const li of $$(P0 + '.bl')) {
    const k = `p|${li.dataset.k}`, b = $('.bz>b', li); put(k, li, { box: 1 }); if (!b.children.length) put(k + '|v', b, { num: 1, post: li.dataset.k });
    if (!$('.bk', li)?.hidden) for (const z of $$('.kz', li)) { const id = `${k}|${z.dataset.a || $('span', z).textContent}${z.dataset.v || ''}`, i = $('i', z); put(id, z, { s: li, row: 1, klein: 1 }); if (!$('b', z).children.length) put(id + '|v', $('b', z), { num: 1, post: li.dataset.k }); if (i) put(id + '|b', i, { bar: 1 }); }
  }
  for (const el of $$('main>.rest>section')) put('s|' + ($('h2', el)?.textContent || el.className), el, { box: 1 });
  for (const el of $$('main>.rest .row,main>.rest .bud,main>.rest .day,main>.rest .sum li,main>.rest .hint')) {
    const s = el.closest('main>.rest>section'), t = s ? $('h2', s)?.textContent || s.className : '', b = el.matches('[data-a]') ? el : $('[data-a]', el), id = el.matches('.sum li') ? $('span', el)?.firstChild?.textContent : el.matches('.day') ? el.firstElementChild?.textContent : b ? b.dataset.a + b.dataset.v : '';
    put(`${t}|${el.classList[0]}|${id}`, el, { s, row: el.matches('.row') }); const v = $('.sum li b', s || el) && el.matches('.sum li') ? $('b', el) : null, i = $('.bar i', el);
    if (v) put(`${t}|v|${id}`, v, { num: 1 }); if (i) put(`${t}|b|${id}`, i, { bar: 1 });
  }
  return out.filter(x => x.el);
}
const long = e => e.style.width || getComputedStyle(e.parentNode).getPropertyValue('--p');
function look() {
  const r = $('main>.rest'); if (!MO.on() || !r || !MO.last) return null; const m = new Map(), tops = new Map();
  for (const x of things()) {
    if (x.num) m.set(x.k, { t: x.el.textContent }); else if (x.bar) m.set(x.k, { w: long(x.el) });
    else { const y = x.el.getBoundingClientRect().top; if (x.box) tops.set(x.el, y); m.set(x.k, { y, rel: y - (tops.get(x.s) ?? 0), s: !!x.s }); }
  }
  return { ...MO.last, sy: scrollY, top: r.getBoundingClientRect().top, m };
}
/* Aufruf vor und nach dem Zeichnen. Mehrere Zeichenvorgänge hintereinander zählen als einer. */
const beforeDraw = () => { if (!MO.before) MO.before = look(); };
function afterDraw() {
  const first = !MO.last; MO.last = { tab: UI.tab, ym: ymNow(), y: UI.y, hide: HIDE }; if (first) MO.first = 1; if (MO.soon) return; MO.soon = 1;
  requestAnimationFrame(() => { MO.soon = 0; const b = MO.before, f = MO.first; MO.before = null; MO.first = 0; let wait = 0; if (MO.on()) { if (b) wait = play(b) || 0; else if (f) auftakt(); } MO.dir = 0; tallyDraw(f ? 900 : wait); });
}
const order = t => Object.keys(VIEWS).indexOf(areaOf(t));
/* Beim Start zählt sich die Rechnung einmal zusammen: Posten für Posten, dann das Ergebnis, dann der Strich. */
function auftakt() {
  const l = $$('main>.panel .bl'), big = $('main>.panel .hero .big'), zero = t => t.replace(/[1-9]/g, '0'), t = 90 * l.length + 120; if (!big) return;
  l.forEach((e, i) => { MO.run(e, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 380, { delay: 70 * i, easing: MO.soft }); const b = $('.bz>b', e); if (!b.children.length) roll(b, zero(b.textContent), 70 * i + 60, 520); });
  if (numOf(big.textContent)) roll(big, zero(big.textContent), t, 640); strike(big.closest('.hero'), t + 460);
}
/* Dasselbe im Abschluss: Die Seite rechnet vor, was übrig ist. Bleibt etwas übrig, fallen ein paar Papierstreifen. */
function abrechnen(p, party) {
  const l = $$('.bl', p), big = $('.hero .big', p), zero = t => t.replace(/[1-9]/g, '0'), t = 110 * l.length + 260; if (!big || !MO.on()) return;
  requestAnimationFrame(() => {
    l.forEach((e, i) => { MO.run(e, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 380, { delay: 200 + 110 * i, easing: MO.soft }); roll($('.bz>b', e), zero($('.bz>b', e).textContent), 200 + 110 * i, 520); });
    if (numOf(big.textContent)) roll(big, zero(big.textContent), t, 640); strike(big.closest('.hero'), t + 460);
  });
  if (party && !HIDE) setTimeout(() => { if (!big.isConnected || !D().open) return; const z = spot(big); if (seen(z)) streamer(z.left + z.width / 2, z.top + z.height / 2, 60); }, t + 900);
}
function play(b) {
  const r = $('main>.rest'), p = $('main>.panel'); if (!r || !p) return 0;
  const same = b.tab === UI.tab, month = same && (b.ym !== ymNow() || b.y !== UI.y), H = innerHeight, top = r.getBoundingClientRect().top, say = MO.say; MO.say = null;
  /* wait: das Blatt geht zu. land: der Betrag kommt in seiner Zeile an. Danach rollt die Zeile, dann das Ergebnis, dann kommt der Strich. */
  const wait = MO.ghost ? 150 : 0, land = say && same && fly(say, wait) || 0;
  const d = phone() && b.sy < 60 && scrollY < 60 ? clamp(b.top - top, -420, 420) : 0; if (same && !month && Math.abs(d) > 2) MO.run(r, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], 420, { delay: wait, easing: MO.soft });
  if (!same || month) {
    const dir = month ? Math.sign((ymNow() > b.ym ? 1 : -1) * (b.ym !== ymNow() ? 1 : UI.y > b.y ? 1 : -1)) : MO.dir, x = dir * 34, parts = [...$$(':scope>:not(.demo)', p).filter(e => !month || !e.matches('.top,.mon')), ...[...r.children].slice(0, 5)];
    parts.forEach((c, i) => MO.run(c, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], 420, { delay: Math.min(6, i) * 26, easing: MO.soft })); if (month) MO.run($('.top h1', p), [{ opacity: 0, transform: `translateX(${x / 2}px)` }, { opacity: 1, transform: 'none' }], 300);
    strike(p, 260); return 300;
  }
  if (b.hide !== HIDE) { if (!HIDE) for (const e of $$('main .big,main .bz>b,main .kz>b')) MO.run(e, [{ filter: 'blur(9px)', opacity: .4 }, { filter: 'blur(0)', opacity: 1 }], 300); return 0; }
  const tops = new Map(), now = things(), neu = []; for (const x of now) if (!x.num && !x.bar) { x.y = x.el.getBoundingClientRect().top; if (x.box) tops.set(x.el, x.y); x.rel = x.y - (tops.get(x.s) ?? 0); }
  const t1 = land || wait, t2 = t1 + (land ? 260 : 60); let sum = 0;
  for (const x of now) {
    const o = b.m.get(x.k);
    if (x.num) { if (!o || o.t === x.el.textContent) continue; if (x.big) { sum = numOf(x.el.textContent) - numOf(o.t); roll(x.el, o.t, t2, 560); strike(x.el.closest('.hero'), t2 + 420); } else { roll(x.el, o.t, t1); if (land && x.post === say.post && x.k === `p|${x.post}|v#1`) glow(x.el.closest('.bz'), t1); } continue; }
    if (x.bar) { const w = long(x.el); if (o && o.w !== w) { if (x.el.style.width) MO.run(x.el, [{ width: o.w }, { width: w }], 520, { delay: t1, easing: MO.soft }); else if (+w) MO.run(x.el, [{ transform: `scaleX(${o.w / w})` }, { transform: 'none' }], 520, { delay: t1, easing: MO.soft }); } continue; }
    if (x.y > H + 80 || x.y < -200) continue; if (!o) { if (x.row) neu.push(x); continue; }
    const dy = x.s && o.s ? o.rel - x.rel : o.y - x.y; if (Math.abs(dy) > 1 && Math.abs(dy) < H) MO.run(x.el, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], 420, { delay: wait, easing: MO.soft });
  }
  /* Eine neue Zeile klappt an ihrem Platz auf und ist kurz hinterlegt. */
  if (neu.length < 4) for (const x of neu) { MO.run(x.el, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 360, { delay: t1, easing: MO.spring }); if (!x.klein) glow(x.el, t1 + 60, 1400); }
  /* Ändert sich das Ergebnis, ohne dass ein Betrag hineinfliegt, steht der Unterschied kurz daneben. */
  if (sum && !land && !HIDE && Math.abs(sum) >= .5) differ($('main>.panel .hero .big'), sum, t2);
  return t2;
}
const glow = (e, wait, ms = 900) => MO.run(e, [{ boxShadow: '0 0 0 100px var(--soft2) inset,0 0 0 8px var(--soft2)' }, { boxShadow: '0 0 0 100px var(--soft2) inset,0 0 0 8px var(--soft2)', offset: .35 }, { boxShadow: '0 0 0 100px transparent inset,0 0 0 8px transparent' }], ms, { delay: wait, easing: 'ease-out' });
function differ(big, sum, wait) {
  const z = spot(big); if (!seen(z)) return; const e = document.createElement('b'); e.className = 'mehrw'; e.setAttribute('aria-hidden', 'true'); e.textContent = `${sum > 0 ? '+' : '−'}${nd0.format(Math.abs(Math.round(sum)))} €`; e.style.color = `var(--${sum > 0 ? 'good' : 'mute'})`; e.style.top = `${z.top - 14}px`; e.style.right = `${innerWidth - z.right}px`; document.body.append(e);
  const a = MO.run(e, [{ opacity: 0, transform: 'translateY(16px) scale(.8)' }, { opacity: 1, transform: 'none', offset: .16, easing: 'linear' }, { opacity: 1, transform: 'none', offset: .72, easing: 'ease-in' }, { opacity: 0, transform: 'translateY(-14px)' }], 1500, { delay: wait, easing: 'cubic-bezier(.2,1.3,.5,1)' }); if (a) a.onfinish = a.oncancel = () => e.remove(); else e.remove();
}

/* ---- Der gespeicherte Betrag fliegt in den Posten, in dem er jetzt zählt ---- */
const postOf = t => !t ? '' : INCOME.includes(t.cat) ? 'in' : t.cat === 'sparen' ? 'saved' : t.rid ? 'fix' : 'spent';
const sayFrom = (el, amount) => { const r = el && spot(el); MO.say = !HIDE && MO.on() && seen(r) ? { t: zahl(Math.abs(amount)), r, size: parseFloat(getComputedStyle(el).fontSize), post: postOf(S.tx.find(t => t.id === MO.goal)) } : null; };
/* Gibt zurück, nach wie vielen Millisekunden der Betrag ankommt. 0: Es gibt kein Ziel auf der Seite. */
function fly(w, wait) {
  const id = CSS.escape(String(MO.goal)), row = $(`main .rest [data-a="edit-tx"][data-v="${id}"] .a`), post = UI.tab === 'home' && $(`main>.panel .bl[data-k="${w.post}"] .bz>b`); MO.goal = null;
  const to = [post, UI.tab === 'home' && $('main .hero .big'), row].find(e => e && seen(e.getBoundingClientRect())); if (!to) return 0; const z = to.getBoundingClientRect();
  const e = document.createElement('b'); e.className = 'flug'; e.textContent = w.t; e.setAttribute('aria-hidden', 'true'); Object.assign(e.style, { fontSize: `${w.size}px`, left: `${w.r.right}px`, top: `${w.r.top + w.r.height / 2}px` }); document.body.append(e);
  const k = parseFloat(getComputedStyle(to).fontSize) / w.size, x = z.right - w.r.right, y = z.top + z.height / 2 - w.r.top - w.r.height / 2, ms = clamp(300 + Math.hypot(x, y) * .45, 380, 620), at = (t, s) => `translate(${x * t - e.offsetWidth}px,${y * t - 26 * Math.sin(Math.PI * t)}px) translateY(-50%) scale(${s})`;
  /* Leichter Bogen: hebt ab, wird kleiner, taucht in die Zeile ein. */
  const f = Array.from({ length: 13 }, (_, i) => { const t = i / 12, q = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; return { transform: at(q, 1.08 + (k - 1.08) * q), opacity: t > .92 ? 1 - (t - .92) / .08 : 1, color: getComputedStyle(to).color }; });
  e.style.transformOrigin = '100% 50%'; const a = MO.run(e, f, ms, { delay: Math.max(0, wait - 120), easing: 'linear' }); if (a) a.onfinish = a.oncancel = () => e.remove(); else { e.remove(); return 0; }
  return Math.max(0, wait - 120) + ms - 30;
}
/* Der Knopf unten bestätigt mit einem Haken. */
function haken() {
  const b = $('.fuss .plus'); if (!b || !MO.on()) return; $('.hak', b)?.remove(); b.insertAdjacentHTML('beforeend', '<svg class="hak" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" stroke-dasharray="1" d="M4.500 12.500l5 5L19.500 7"/></svg>'); const s = $('.hak', b);
  MO.run($('span', b), [{ opacity: 1 }, { opacity: 0, offset: .1 }, { opacity: 0, offset: .86 }, { opacity: 1 }], 1500, { fill: 'both', easing: 'linear' }); MO.run(s, [{ transform: 'scale(.6)' }, { transform: 'none' }], 520, { delay: 180, easing: MO.spring });
  const a = MO.run($('path', s), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0, offset: .24, easing: 'linear' }, { strokeDashoffset: 0, opacity: 1, offset: .86 }, { strokeDashoffset: 0, opacity: 0 }], 1320, { delay: 180, fill: 'both', easing: 'cubic-bezier(.5,0,.2,1)' }); if (a) a.onfinish = a.oncancel = () => s.remove(); else s.remove();
}

/* ---- Geschafft ---- */
/* Neue Striche zeichnen sich nacheinander. Bei runden Zahlen fallen ein paar Papierstreifen. */
const RUND = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 365];
function tallyDraw(wait = 0) {
  const b = $('main>.panel .tally'), n = +b?.dataset.n, old = S.settings.serie; if (!b || n === old) return;
  /* Liegt die Strichliste noch unter dem Rand, wartet der neue Strich, bis man sie sieht. */
  if (MO.on() && window.IntersectionObserver && b.getBoundingClientRect().top > innerHeight - 110) { MO.eye?.disconnect(); MO.eye = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; MO.eye.disconnect(); if (b.isConnected) tallyDraw(60); }, { rootMargin: '0px 0px -96px 0px' }); return void MO.eye.observe(b); }
  const l = $$('.neu', b).slice(-6); S.settings.serie = n; save(); if (!MO.on()) return;
  l.forEach((e, i) => { e.style.strokeDasharray = '1'; const a = MO.run(e, [{ strokeDashoffset: 1, stroke: 'var(--pop)' }, { strokeDashoffset: 0, stroke: 'var(--pop)', offset: .3 }, { strokeDashoffset: 0, stroke: 'var(--pop)', offset: .7 }, { strokeDashoffset: 0 }], 1300, { delay: wait + 260 + 130 * i, easing: 'cubic-bezier(.4,0,.2,1)' }); if (a) a.onfinish = () => { e.style.strokeDasharray = ''; }; });
  const z = $('svg', b).getBoundingClientRect(); if (RUND.some(x => x > old && x <= n) && seen(z)) setTimeout(() => { if (b.isConnected && !D().open) streamer(z.right, z.top + 6, 26); }, wait + 420 + 130 * l.length);
}
/* Papierstreifen in den Farben der App. Sie liegen über allem, fangen aber keinen Tipp ab. */
function streamer(x, y, n = 70, k = 1) {
  if (!MO.on()) return; const box = document.createElement('div'), c = ['--acc', '--bar', '--bar2', '--pop', '--good', '--pop']; box.className = 'kf'; box.setAttribute('aria-hidden', 'true'); (D().open ? D() : document.body).append(box); let left = n;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'); e.style.background = `var(${c[i % c.length]})`; e.style.left = `${x}px`; e.style.top = `${y}px`; box.append(e);
    const w = -Math.PI / 2 + (Math.random() - .5) * 2.5, v = (260 + Math.random() * 420) * Math.sqrt(k), vx = Math.cos(w) * v, vy = Math.sin(w) * v, r = (Math.random() - .5) * 1400, ry = Math.random() * 1200, T = 1.5 + Math.random() * .9;
    /* Wurf mit Luftwiderstand, danach sinken sie gleichmäßig. */
    const f = Array.from({ length: 15 }, (_, j) => { const t = j / 14 * T, q = (1 - Math.exp(-2.6 * t)) / 2.6, fall = 210 * (t - q); return { transform: `translate(${(vx * q).toFixed(1)}px,${(vy * q + fall).toFixed(1)}px) rotate(${(r * t / T).toFixed(0)}deg) rotateY(${(ry * t / T).toFixed(0)}deg)`, opacity: j > 11 ? (14 - j) / 3 : 1 }; });
    const a = MO.run(e, f, T * 1000, { easing: 'linear', delay: Math.random() * 60 }), end = () => { if (!--left) box.remove(); }; if (a) a.onfinish = a.oncancel = end; else end();
  }
}
/* Zählt eine Zahl von null hoch. Danach steht genau der Text da, der vorher schon da stand. */
function countUp(el, cents, fmt, ms = 900) {
  const to = el.textContent; if (!MO.on() || HIDE) return; const t0 = performance.now(), step = t => { const q = clamp((t - t0) / ms, 0, 1), e = 1 - (1 - q) ** 4; if (!el.isConnected) return; el.textContent = q < 1 ? fmt(Math.round(cents * e / 100) * 100) : to; if (q < 1) requestAnimationFrame(step); }; el.textContent = fmt(0); requestAnimationFrame(step);
}
/* Welche Sparziele voll sind. change() vergleicht vorher und nachher. */
const reached = () => { const o = { all: new Set(), won: new Set() }; for (const g of S.goals) { o.all.add(g.id); if (goalInfo(S, g, today()).saved >= g.target) o.won.add(g.id); } return o; };
function cheer(had) {
  const now = reached(), id = [...now.won].find(i => had.all.has(i) && !had.won.has(i)); if (!id) return;
  setTimeout(() => { if (!D().open && !LOCKED && S.goals.some(g => g.id === id)) wonSheet(id); }, MO.on() ? 1150 : 200);
}
function wonSheet(id) {
  const g = S.goals.find(g => g.id === id), i = goalInfo(S, g, today()), l = S.tx.filter(t => t.goal === id && t.date <= today()), first = l.length ? l.reduce((a, t) => t.date < a ? t.date : a, l[0].date) : null, days = first ? daysBetween(first, today()) : 0, m = Math.round(days / 30.4), n = zahl0(i.saved);
  sheet('Geschafft', `<div class="fertig"><p class="lab">${esc(g.name)}</p>${hero('', n)}<p class="gap">${l.length > 1 && m > 0 ? `In ${m === 1 ? 'einem Monat' : `${m} Monaten`} mit ${l.length} Einzahlungen zusammengespart.` : 'Das Ziel ist erreicht.'}</p></div><button class="btn" data-a="close">Fertig</button>${i.rec ? `<button class="btn sec" data-a="goal-stop" data-v="${id}">Rate von ${eur0(i.rate)} beenden</button>` : ''}<button class="link mitte" data-a="goal">Nächstes Ziel anlegen</button>`);
  const box = $('.fertig'); $('.hero>div', box)?.remove(); countUp($('.big', box), i.saved, zahl0); strike(box, 900); setTimeout(() => { if (!box.isConnected) return; const z = $('.big', box).getBoundingClientRect(); streamer(z.left + z.width / 2, z.top + z.height / 2, 90, 1.25); }, 820);
}

/* ---- Umschalter: Die helle Fläche gleitet zur neuen Auswahl ---- */
function pill(b) {
  const box = b.closest('.seg'); if (!box || !MO.on()) return null; const old = $('[aria-pressed=true]', box)?.getBoundingClientRect(), root = b.closest('dialog,main') || document, i = $$('.seg', root).indexOf(box); if (!old) return null;
  return () => {
    const host = box.isConnected ? box : $$('.seg', root)[i], n = host && $('[aria-pressed=true]', host); if (!n) return; const r = n.getBoundingClientRect(); if (Math.abs(old.left - r.left) < 2 && Math.abs(old.top - r.top) < 2 || Math.abs(old.top - r.top) > 60) return;
    MO.run(n, [{ transformOrigin: '0 0', transform: `translate(${old.left - r.left}px,${old.top - r.top}px) scaleX(${old.width / r.width})` }, { transformOrigin: '0 0', transform: 'none' }], 380, { pseudoElement: '::before', easing: MO.soft });
  };
}

/* ---- Blätter: wachsen aus dem, was du angetippt hast, und gehen dorthin zurück ---- */
/* Ausschnitt eines Blatts, der genau auf dem Rechteck s liegt. */
function cut(d, s, round = 16) {
  const w = Math.min(s.width, d.width), h = Math.min(s.height, d.height), x = clamp(s.left - d.left, 0, d.width - w), y = clamp(s.top - d.top, 0, d.height - h);
  return { clipPath: `inset(${y}px ${d.width - x - w}px ${d.height - y - h}px ${x}px round ${round}px)`, transform: `translate(${s.left - d.left - x}px,${s.top - d.top - y}px)` };
}
/* Fläche der Schrift, nicht die der ganzen Zeile. */
const spot = el => { if (!el.matches('.big')) return el.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
const seen = r => r && r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
const whole = () => ({ clipPath: 'inset(0 0 0 0 round 18px)', transform: 'none' });
/* Nach showModal. src ist das angetippte Element, solange dessen Aktion läuft. */
function grown() {
  const d = D(), s = MO.src, r = s?.getBoundingClientRect(); MO.from = !s || D().contains(s) ? null : s.closest('.fuss') ? '.fuss .plus' : s.closest('.kopf') ? '.kopf [data-a=settings]' : s.dataset.a ? `main [data-a="${CSS.escape(s.dataset.a)}"][data-v="${CSS.escape(s.dataset.v || '')}"]` : null;
  if (!MO.on()) return; d.classList.add('mo'); const col = s && getComputedStyle(s).backgroundColor, rad = s && parseFloat(getComputedStyle(s).borderRadius) || 10, full = s && !/, 0\)$|transparent/.test(col);
  /* Erst messen, wenn das Blatt gefüllt ist. Das Bild davor hat noch niemand gesehen. */
  requestAnimationFrame(() => { if (d.open) grew(d, r, col, rad, full); });
}
function grew(d, r, col, rad, full) {
  if (!seen(r)) return void MO.run(d, [{ transform: 'translateY(48px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); const box = d.getBoundingClientRect();
  MO.run(d, [cut(box, r, rad), whole()], 440, { easing: MO.soft }); MO.run(d.firstElementChild, [{ opacity: 0 }, { opacity: 0, offset: .12 }, { opacity: 1, offset: .7 }, { opacity: 1 }], 320);
  if (full) { const c = document.createElement('i'); c.className = 'haut'; c.style.background = col; d.append(c); const a = MO.run(c, [{ opacity: 1 }, { opacity: 0 }], 240, { fill: 'both', easing: 'ease-out' }); if (a) a.onfinish = () => c.remove(); else c.remove(); }
}
/* Ein Blatt ersetzt das andere: Die Oberkante läuft auf die neue Höhe, der Inhalt schiebt nach. */
function swapped(h0, back) {
  const d = D(); if (!MO.on()) return; requestAnimationFrame(() => {
  const dy = d.offsetHeight - h0; if (!d.open) return;
  if (phone() && Math.abs(dy) > 3) { const c = getComputedStyle(d).backgroundColor; MO.run(d, [{ transform: `translateY(${dy}px)`, boxShadow: `0 ${Math.max(0, -dy)}px 0 0 ${c}` }, { transform: 'none', boxShadow: `0 0 0 0 ${c}` }], 300); }
  for (const c of [...d.firstElementChild.children].slice(1, 14)) MO.run(c, [{ opacity: 0, transform: `translateX(${back ? -20 : 20}px)` }, { opacity: 1, transform: 'none' }], 240);
  });
}
/* Vor dem Schließen: Das Blatt selbst ist sofort zu. Was sich noch bewegt, ist ein Abbild ohne Namen und ohne Knöpfe. */
function leaving() {
  const d = D(); if (!MO.on() || !d.open) return; MO.ghost?.remove(); const r = d.getBoundingClientRect(), g = document.createElement('div'), c = d.firstElementChild.cloneNode(true), y = d.scrollTop, back = Math.max(0, 1 - (parseFloat(d.style.getPropertyValue('--zug')) || 0));
  g.className = 'geist'; g.inert = true; g.setAttribute('aria-hidden', 'true'); const i0 = $$('input,select,textarea', d), i1 = $$('input,select,textarea', c); i1.forEach((e, i) => { if (i0[i].type === 'checkbox') e.checked = i0[i].checked; else if (i0[i].type !== 'file') e.value = i0[i].value; });
  for (const e of [c, ...$$('*', c)]) for (const k of ['id', 'name', 'data-a', 'data-v', 'autofocus', 'role', 'aria-label']) e.removeAttribute(k);
  const s = document.createElement('div'); s.className = 'blatt'; Object.assign(s.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); c.style.marginTop = `${-y}px`; s.append(c); g.append(s); document.body.append(g);
  const flies = !!MO.say; if (flies) for (const e of $$('.bigamt,.zeile .be', c)) e.style.visibility = 'hidden';
  MO.ghost = g; MO.quit = r.height; const from = MO.from; MO.from = null; d.classList.remove('mo'); d.style.transform = ''; d.style.removeProperty('--zug');
  requestAnimationFrame(() => {
    MO.quit = 0; const aim = MO.aim; MO.aim = null; const done = () => { g.remove(); if (MO.ghost === g) MO.ghost = null; }; if (d.open || !MO.on()) return done();
    /* Fliegt der Betrag selbst in seinen Posten, gleitet das Blatt nur nach unten weg. Sonst geht es dorthin, wo es herkam. */
    const goal = !flies && [aim && $(`main .rest [data-a="edit-tx"][data-v="${CSS.escape(String(aim))}"]`), !aim && from && $(from)].find(e => e && seen(e.getBoundingClientRect())), t = goal && spot(goal), ms = 320;
    MO.run(g, [{ backgroundColor: `rgb(11 17 24 / ${.65 * back})` }, { backgroundColor: 'rgb(11 17 24 / 0)' }], 220, { fill: 'both' });
    const a = MO.run(s, t ? [{ ...whole(), opacity: 1 }, { opacity: 1, offset: .55 }, { ...cut(r, t, 12), opacity: 0 }] : [{ transform: 'none' }, { transform: `translateY(${Math.max(80, innerHeight - r.top)}px)` }], ms, { fill: 'both', easing: t ? 'cubic-bezier(.4,.1,.2,1)' : 'cubic-bezier(.4,0,.8,.6)' });
    if (t) MO.run(c, [{ opacity: 1 }, { opacity: 0 }], 190, { fill: 'both', easing: 'linear' });
    if (a) a.onfinish = a.oncancel = done; else done(); setTimeout(done, ms + 300);
  });
}

/* Verlässt man ein Feld, weil man woanders tippt, räumt die App erst nach dem Tipp um. Sonst rutscht der Knopf unter dem Finger weg und der Tipp ginge verloren. */
let PRESS = 0; const WAIT = [];
const settle = fn => { if (PRESS) WAIT.push(fn); else fn(); };
document.addEventListener('pointerdown', () => { clearTimeout(PRESS); PRESS = -1; }, { passive: true, capture: true });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { clearTimeout(PRESS); PRESS = setTimeout(() => { PRESS = 0; for (const f of WAIT.splice(0)) f(); }, 90); }, { passive: true, capture: true });

/* ---- Finger: Blatt am Kopf nach unten ziehen, Monat auf der Rechnung zur Seite wischen ---- */
let DRAG = null; const moving = () => $$('main>.panel>:not(.top,.mon,.demo)');
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return; const t = e.target, top = t.closest('dialog .top'), p = !top && phone() && !D().open && ['home', 'list', 'cal', 'year'].includes(UI.tab) && !LOCKED && t.closest('main>.panel') && !t.closest('.hc');
  DRAG = top && phone() ? { kind: 'sheet', x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId } : p ? { kind: 'month', x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId } : null;
}, { passive: true });
document.addEventListener('pointermove', e => {
  const g = DRAG; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (!g.go) { if (g.kind === 'sheet' ? dy > 8 && dy > Math.abs(dx) : Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) g.go = 1; else { if (Math.abs(dx) + Math.abs(dy) > 24) DRAG = null; return; } }
  if (g.kind === 'sheet') { const d = D(), y = Math.max(0, dy); d.style.transform = `translateY(${y}px)`; d.style.setProperty('--zug', Math.min(1, y / d.offsetHeight).toFixed(3)); }
  else for (const h of moving()) h.style.transform = `translateX(${dx * .4}px)`;
}, { passive: true });
const dragEnd = e => {
  const g = DRAG; DRAG = null; if (!g?.go) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, v = 1 / Math.max(1, e.timeStamp - g.t), ok = e.type === 'pointerup'; MO.hits = performance.now();
  if (g.kind === 'sheet') {
    const d = D(), y = Math.max(0, dy); if (ok && (y > 130 || (y > 40 && y * v > .5))) { MO.from = null; return A.close(); }
    d.style.transform = ''; d.style.removeProperty('--zug'); MO.run(d, [{ transform: `translateY(${y}px)` }, { transform: 'none' }], 240); return;
  }
  const l = moving(); if (ok && (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && Math.abs(dx) * v > .4))) { if (UI.tab === 'year') { const b = $(`[data-a=year-go][data-v="${dx < 0 ? 1 : -1}"]`); if (b && !b.disabled) return A['year-go'](b.dataset.v); } else return A.month(dx < 0 ? 1 : -1); }
  for (const h of l) { h.style.transform = ''; MO.run(h, [{ transform: `translateX(${dx * .4}px)` }, { transform: 'none' }], 420, { easing: MO.spring }); }
};
document.addEventListener('pointerup', dragEnd); document.addEventListener('pointercancel', dragEnd);
/* Nach einem Zug zählt das Loslassen nicht als Tipp. */
document.addEventListener('click', e => { if (e.target.id === 'tap') return; if (performance.now() - MO.hits < 60) { e.stopPropagation(); e.preventDefault(); } MO.hits = -1e9; }, true);
/* Aufklappen: Die Höhe läuft mit, statt zu springen. */
document.addEventListener('click', e => { const d = e.target.closest?.('summary')?.parentNode; if (!d || !MO.on()) return; const h = d.offsetHeight; requestAnimationFrame(() => { if (d.offsetHeight !== h) MO.run(d, [{ height: `${h}px`, overflow: 'clip' }, { height: `${d.offsetHeight}px`, overflow: 'clip' }], 240); }); });
/* Ohne diesen Zuhörer kennt das iPhone kein :active. */
document.addEventListener('touchstart', () => {}, { passive: true });

/* ---- Tastatur: Das iPhone legt sie über die Seite. Das Blatt rückt darüber, damit „Speichern“ erreichbar bleibt. ---- */
function keys() {
  const v = window.visualViewport, root = document.documentElement; if (!v) return; const full = root.clientHeight, gap = Math.round(full - v.height - v.offsetTop), on = D().open && v.scale < 1.05 && full - v.height > 140;
  root.classList.toggle('tast', on); if (!on) return; root.style.setProperty('--tast', `${Math.max(0, gap)}px`); root.style.setProperty('--platz', `${Math.round(v.height)}px`);
  const e = document.activeElement; if (e && D().contains(e)) requestAnimationFrame(() => e.scrollIntoView({ block: 'nearest' }));
}
window.visualViewport?.addEventListener('resize', keys); window.visualViewport?.addEventListener('scroll', keys);
