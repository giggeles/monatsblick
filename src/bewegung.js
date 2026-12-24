/* Bewegung: zeigt, was sich geändert hat und woher ein Blatt kommt. Mehr nicht.
   Regel: Die App ist immer schon fertig gezeichnet, bevor sich etwas bewegt. Kein Tipp wartet auf eine Animation, und nichts wird erst durch sie sichtbar.
   Wer am iPhone „Bewegung reduzieren“ einschaltet, bekommt keine. */
const MO = {
  calm: matchMedia('(prefers-reduced-motion: reduce)'), ease: 'cubic-bezier(.22,.8,.24,1)', src: null, from: null, aim: null, ghost: null, before: null, hits: -1e9, quit: 0, last: null, say: null,
  on() { return !this.calm.matches && !document.hidden && !LOCKED && !!Element.prototype.animate; },
  run(el, frames, ms = 300, o = {}) { if (!el || !this.on()) return null; try { return el.animate(frames, { duration: ms, easing: this.ease, fill: 'backwards', ...o }); } catch { return null; } }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), phone = () => innerWidth <= 560;

/* ---- Zahlen: Nur die Ziffern, die sich ändern, rollen weiter. Mehr rollt nach oben, weniger nach unten. ---- */
const numOf = t => +t.replace(/[^\d−,]/g, '').replace('−', '-').replace(',', '.') || 0;
function roll(el, old, wait = 0) {
  const to = el.textContent; if (!MO.on() || old === to || to.length > 18 || !/\d/.test(old) || !/\d/.test(to) || el.children.length) return;
  const up = numOf(to) > numOf(old), a = [...old], b = [...to]; let k = 0;
  el.innerHTML = b.map((c, i) => { const o = a[a.length - b.length + i] ?? ''; return o === c ? esc(c) : `<i class="z"><i data-o="${esc(o)}">${esc(c)}</i></i>`; }).join('');
  el.classList.add(up ? 'zu' : 'ab'); const l = $$('.z>i', el).reverse(), end = () => { if (el.isConnected && el.textContent === to) el.textContent = to; el.classList.remove('zu', 'ab'); };
  const runs = l.map(i => MO.run(i, [{ transform: `translateY(${up ? 100 : -100}%)` }, { transform: 'none' }], 420, { delay: wait + 28 * k++ })); if (runs.at(-1)) runs.at(-1).onfinish = end; else end();
}

/* ---- Ansicht: Zustand merken, neu zeichnen, vom alten zum neuen Zustand laufen ---- */
/* Jede Zeile, jeder Balken und jede Zahl hat einen Namen, unter dem sie auch nach dem Neuzeichnen wiederzufinden ist. */
function things() {
  const n = {}, out = [], put = (k, el, o) => { n[k] = (n[k] || 0) + 1; out.push({ k: `${k}#${n[k]}`, el, ...o }); };
  put('gross', $('main>.panel .hero .big'), { num: 1 }); for (const li of $$('main>.panel .facts li')) put('f|' + li.firstChild.textContent, li.lastChild, { num: 1 });
  for (const el of $$('main>.rest>section')) put('s|' + ($('h2', el)?.textContent || el.className), el, { box: 1 });
  for (const el of $$('main>.rest .row,main>.rest .bud,main>.rest .day,main>.rest .sum li,main>.rest .hint')) {
    const s = el.closest('main>.rest>section'), t = s ? $('h2', s)?.textContent || s.className : '', b = el.matches('[data-a]') ? el : $('[data-a]', el), id = el.matches('.sum li') ? $('span', el)?.firstChild?.textContent : el.matches('.day') ? el.firstElementChild?.textContent : b ? b.dataset.a + b.dataset.v : '';
    put(`${t}|${el.classList[0]}|${id}`, el, { s, row: el.matches('.row') }); const v = $('.sum li b', s || el) && el.matches('.sum li') ? $('b', el) : null, i = $('.bar i', el);
    if (v) put(`${t}|v|${id}`, v, { num: 1 }); if (i) put(`${t}|b|${id}`, i, { bar: 1 });
  }
  return out.filter(x => x.el);
}
function look() {
  const r = $('main>.rest'); if (!MO.on() || !r || !MO.last) return null; const m = new Map(), tops = new Map();
  for (const x of things()) {
    if (x.num) m.set(x.k, { t: x.el.textContent }); else if (x.bar) m.set(x.k, { w: x.el.style.width });
    else { const y = x.el.getBoundingClientRect().top; if (x.box) tops.set(x.el, y); m.set(x.k, { y, rel: y - (tops.get(x.s) ?? 0), s: !!x.s }); }
  }
  return { ...MO.last, sy: scrollY, top: r.getBoundingClientRect().top, m };
}
/* Aufruf vor und nach dem Zeichnen. Mehrere Zeichenvorgänge hintereinander zählen als einer. */
const beforeDraw = () => { if (!MO.before) MO.before = look(); };
function afterDraw() { MO.last = { tab: UI.tab, ym: ymNow(), y: UI.y, hide: HIDE }; if (!MO.before || MO.soon) return; MO.soon = 1; requestAnimationFrame(() => { MO.soon = 0; const b = MO.before; MO.before = null; if (b && MO.on()) play(b); }); }
const order = t => { const a = areaOf(t); return [Object.keys(VIEWS).indexOf(a), VIEWS[a].findIndex(v => v[0] === t)]; };
function play(b) {
  const r = $('main>.rest'), p = $('main>.panel'); if (!r || !p) return;
  const same = b.tab === UI.tab, wait = MO.ghost ? 170 : MO.say ? 260 : 0, month = same && (b.ym !== ymNow() || b.y !== UI.y), H = innerHeight, top = r.getBoundingClientRect().top;
  /* Der dunkle Kopf wächst oder schrumpft, der helle Bogen geht mit. */
  const d = phone() && b.sy < 60 && scrollY < 60 ? clamp(b.top - top, -320, 320) : 0;
  if (Math.abs(d) > 2) { MO.run(r, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], 340); if (d > 0) MO.run(p, [{ boxShadow: `0 ${d}px 0 0 ${getComputedStyle(p).backgroundColor}` }, { boxShadow: `0 0 0 0 ${getComputedStyle(p).backgroundColor}` }], 340); }
  if (!same || month) {
    const [a0, i0] = order(b.tab), [a1, i1] = order(UI.tab), dir = month ? Math.sign((ymNow() > b.ym ? 1 : -1) * (b.ym !== ymNow() ? 1 : UI.y > b.y ? 1 : -1)) : a0 !== a1 ? 0 : Math.sign(i1 - i0), x = dir * 20;
    for (const c of [...r.children].slice(0, 7)) MO.run(c, [{ opacity: 0, transform: x ? `translateX(${x}px)` : 'none' }, { opacity: 1, transform: 'none' }], 260);
    if (!month) for (const c of $$('.hero>:not(svg)', p)) MO.run(c, [{ opacity: 0, transform: x ? `translateX(${x}px)` : 'none' }, { opacity: 1, transform: 'none' }], 260);
  }
  if (b.hide !== HIDE) { if (!HIDE) for (const e of $$('main .big,main .facts b')) MO.run(e, [{ filter: 'blur(9px)', opacity: .4 }, { filter: 'blur(0)', opacity: 1 }], 280); return; }
  if (MO.say) { fly(MO.say, wait); MO.say = null; }
  if (!same) return;
  const tops = new Map(), now = things(), neu = []; for (const x of now) if (!x.num && !x.bar) { x.y = x.el.getBoundingClientRect().top; if (x.box) tops.set(x.el, x.y); x.rel = x.y - (tops.get(x.s) ?? 0); }
  for (const x of now) {
    const o = b.m.get(x.k); if (x.num) { if (o) roll(x.el, o.t, wait); continue; } if (x.bar) { if (!month && o && o.w !== x.el.style.width) MO.run(x.el, [{ width: o.w }, { width: x.el.style.width }], 460, { delay: wait }); continue; }
    if (month || x.y > H + 80 || x.y < -200) continue; if (!o) { if (x.row) neu.push(x); continue; }
    const dy = x.s && o.s ? o.rel - x.rel : o.y - x.y; if (Math.abs(dy) > 1 && Math.abs(dy) < H) MO.run(x.el, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], 340, { delay: wait });
  }
  /* Eine neue Zeile klappt an ihrem Platz auf und ist kurz hinterlegt. */
  if (neu.length < 4) for (const x of neu) { MO.run(x.el, [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], 300, { delay: wait + 120 }); MO.run(x.el, [{ boxShadow: '0 0 0 100px var(--soft) inset,0 0 0 8px var(--soft)' }, { boxShadow: '0 0 0 100px var(--soft) inset,0 0 0 8px var(--soft)', offset: .5 }, { boxShadow: '0 0 0 100px transparent inset,0 0 0 8px transparent' }], 1500, { delay: wait + 120, easing: 'ease-out' }); }
}

/* ---- Der gespeicherte Betrag läuft dorthin, wo er jetzt zählt: neben die große Zahl, bis sie nachgezogen hat, oder in seine Zeile ---- */
const sayFrom = (el, amount) => { const r = el?.getBoundingClientRect(); MO.say = !HIDE && MO.on() && seen(r) ? { t: `${amount < 0 ? '−' : '+'}${plain(amount)} €`, r, size: parseFloat(getComputedStyle(el).fontSize) } : null; };
function fly(w, wait) {
  const row = MO.goal && $(`main .rest [data-a="edit-tx"][data-v="${CSS.escape(String(MO.goal))}"] .a`), home = UI.tab === 'home' && $('main .hero .big'), to = home || row; MO.goal = null; if (!to) return; const z = spot(to); if (!seen(z)) return;
  const e = document.createElement('b'); e.className = 'flug'; e.textContent = w.t; e.setAttribute('aria-hidden', 'true'); Object.assign(e.style, { fontSize: `${w.size}px`, left: `${w.r.left + w.r.width / 2}px`, top: `${w.r.top + w.r.height / 2}px` }); document.body.append(e);
  const r = e.getBoundingClientRect(), k = (home ? 22 : 17) / w.size, x = home ? z.right + 14 - w.r.left - w.r.width / 2 : z.right - r.width * k - w.r.left - w.r.width / 2, y = z.top + z.height * (home ? .56 : .5) - w.r.top - w.r.height / 2, fits = !home || z.right + 14 + r.width * k < innerWidth - 12, ink = getComputedStyle(to).color, at = `translate(${x}px,${y}px) translateY(-50%) scale(${k})`;
  const a = MO.run(e, [{ transform: 'translate(-50%,-50%)', opacity: wait ? 1 : 0, color: getComputedStyle(D()).color }, { opacity: 1, offset: .12 }, { transform: at, opacity: fits ? 1 : 0, color: ink, offset: home ? .36 : .7, easing: 'linear' }, { transform: at, opacity: fits && home ? 1 : 0, color: ink, offset: .78, easing: 'ease-in' }, { transform: at, opacity: 0, color: ink }], home ? 1000 : 460, { easing: 'linear' }); if (a) a.onfinish = a.oncancel = () => e.remove(); else e.remove();
}

/* ---- Umschalter: Die helle Fläche gleitet zur neuen Auswahl ---- */
function pill(b) {
  const box = b.closest('.tabs,.seg'); if (!box || !MO.on()) return null; const cls = box.classList.contains('tabs') ? '.tabs' : '.seg', old = $('[aria-pressed=true]', box)?.getBoundingClientRect(), root = b.closest('dialog,main') || document, i = $$('.tabs,.seg', root).indexOf(box); if (!old) return null;
  return () => {
    const host = box.isConnected ? box : $$('.tabs,.seg', root)[i], n = host?.matches(cls) && $('[aria-pressed=true]', host); if (!n) return; const r = n.getBoundingClientRect(); if (Math.abs(old.left - r.left) < 2 && Math.abs(old.top - r.top) < 2 || Math.abs(old.top - r.top) > 60) return;
    MO.run(n, [{ transformOrigin: '0 0', transform: `translate(${old.left - r.left}px,${old.top - r.top}px) scaleX(${old.width / r.width})` }, { transformOrigin: '0 0', transform: 'none' }], 280, { pseudoElement: '::before' }); const c = getComputedStyle(n).color, m = $('[aria-pressed=false]', host); if (m) MO.run(n, [{ color: getComputedStyle(m).color }, { color: c, offset: .45 }, { color: c }], 280);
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
const whole = () => ({ clipPath: 'inset(0 0 0 0 round 20px)', transform: 'none' });
/* Nach showModal. src ist das angetippte Element, solange dessen Aktion läuft. */
function grown() {
  const d = D(), s = MO.src, r = s?.getBoundingClientRect(); MO.from = !s || D().contains(s) ? null : s.closest('nav') ? 'nav .plus' : s.dataset.a ? `main [data-a="${CSS.escape(s.dataset.a)}"][data-v="${CSS.escape(s.dataset.v || '')}"]` : null;
  if (!MO.on()) return; d.classList.add('mo'); const col = s && getComputedStyle(s).backgroundColor, rad = s && parseFloat(getComputedStyle(s).borderRadius) || 10, full = s && !/, 0\)$|transparent/.test(col);
  /* Erst messen, wenn das Blatt gefüllt ist. Das Bild davor hat noch niemand gesehen. */
  requestAnimationFrame(() => { if (d.open) grew(d, r, col, rad, full); });
}
function grew(d, r, col, rad, full) {
  if (!seen(r)) return void MO.run(d, [{ transform: 'translateY(48px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); const box = d.getBoundingClientRect();
  MO.run(d, [cut(box, r, rad), whole()], 340); MO.run(d.firstElementChild, [{ opacity: 0 }, { opacity: 0, offset: .15 }, { opacity: 1, offset: .75 }, { opacity: 1 }], 300);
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
  if (MO.say && $('.bigamt', c)) $('.bigamt', c).style.visibility = 'hidden';
  MO.ghost = g; MO.quit = r.height; const from = MO.from; MO.from = null; d.classList.remove('mo'); d.style.transform = ''; d.style.removeProperty('--zug');
  requestAnimationFrame(() => {
    MO.quit = 0; const aim = MO.aim; MO.aim = null; const done = () => { g.remove(); if (MO.ghost === g) MO.ghost = null; }; if (d.open || !MO.on()) return done();
    /* Nach dem Speichern geht das Blatt in seine neue Zeile oder in die große Zahl, sonst dorthin, wo es herkam. */
    const goal = [aim && $(`main .rest [data-a="edit-tx"][data-v="${CSS.escape(String(aim))}"]`), aim && UI.tab === 'home' && $('main .hero .big'), !aim && from && $(from)].find(e => e && seen(e.getBoundingClientRect())), t = goal && spot(goal), ms = 320;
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

/* ---- Finger: Blatt am Kopf nach unten ziehen, Monat im Kopf zur Seite wischen ---- */
let DRAG = null;
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return; const t = e.target, top = t.closest('dialog .top'), p = !top && phone() && !D().open && ['home', 'list', 'cal', 'year'].includes(UI.tab) && !LOCKED && t.closest('main>.panel') && !t.closest('#burn,.tabs');
  DRAG = top && phone() ? { kind: 'sheet', x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId } : p ? { kind: 'month', x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId } : null;
}, { passive: true });
document.addEventListener('pointermove', e => {
  const g = DRAG; if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
  if (!g.go) { if (g.kind === 'sheet' ? dy > 8 && dy > Math.abs(dx) : Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) g.go = 1; else { if (Math.abs(dx) + Math.abs(dy) > 24) DRAG = null; return; } }
  if (g.kind === 'sheet') { const d = D(), y = Math.max(0, dy); d.style.transform = `translateY(${y}px)`; d.style.setProperty('--zug', Math.min(1, y / d.offsetHeight).toFixed(3)); }
  else { const h = $('main>.panel .hero'); if (h) h.style.transform = `translateX(${dx * .35}px)`; }
}, { passive: true });
const dragEnd = e => {
  const g = DRAG; DRAG = null; if (!g?.go) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, v = 1 / Math.max(1, e.timeStamp - g.t), ok = e.type === 'pointerup'; MO.hits = performance.now();
  if (g.kind === 'sheet') {
    const d = D(), y = Math.max(0, dy); if (ok && (y > 130 || (y > 40 && y * v > .5))) { MO.from = null; return A.close(); }
    d.style.transform = ''; d.style.removeProperty('--zug'); MO.run(d, [{ transform: `translateY(${y}px)` }, { transform: 'none' }], 240); return;
  }
  const h = $('main>.panel .hero'); if (ok && (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && Math.abs(dx) * v > .4))) { if (UI.tab === 'year') { const b = $(`[data-a=year-go][data-v="${dx < 0 ? 1 : -1}"]`); if (b && !b.disabled) return A['year-go'](b.dataset.v); } else return A.month(dx < 0 ? 1 : -1); }
  if (h) { h.style.transform = ''; MO.run(h, [{ transform: `translateX(${dx * .35}px)` }, { transform: 'none' }], 240); }
};
document.addEventListener('pointerup', dragEnd); document.addEventListener('pointercancel', dragEnd);
/* Nach einem Zug zählt das Loslassen nicht als Tipp. */
document.addEventListener('click', e => { if (performance.now() - MO.hits < 60) { e.stopPropagation(); e.preventDefault(); } MO.hits = -1e9; }, true);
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
