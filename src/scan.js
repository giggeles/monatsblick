/* Dateien öffnen: PDF-Text mit PDF.js, Fotos und eingescannte Seiten mit Tesseract. Beides läuft auf dem Gerät.
   Die Bibliotheken liegen neben der App und werden erst beim ersten Einlesen geladen. CSP und connect-src 'none' gelten auch für sie. */
const LIB = { pdf: 'lib/pdf-6.5.438.mjs', pdfw: 'lib/pdf-worker-6.5.438.mjs', ocr: 'lib/ocr-7.0.0.js', ocrw: 'lib/ocr-worker-7.0.0.js', core: 'lib/ocr-core-7.0.0.js', deu: 'lib/ocr-deu-1.js' };
const libUrl = k => new URL(LIB[k], document.baseURI).href;
const script = k => new Promise((ok, no) => { const s = document.createElement('script'); s.src = libUrl(k); s.onload = ok; s.onerror = () => { s.remove(); no(new Error('lib')); }; document.head.append(s); });
let PDFLIB = null, OCR = null;
const loadPdf = () => PDFLIB ||= (async () => { try { const w = await import(libUrl('pdfw')); globalThis.pdfjsWorker ||= w; return await import(libUrl('pdf')); } catch { PDFLIB = null; throw new Error('lib'); } })();
const loadOcr = say => OCR ||= (async () => {
  try {
    if (!self.Tesseract) await script('ocr'); if (!self.OCRDEU) await script('deu');
    /* Meldet der Start einen Fehler, wartet Tesseract sonst ewig. */
    let no; const fail = new Promise((_, r) => { no = r; }); fail.catch(() => {});
    const w = await Promise.race([fail, Tesseract.createWorker([{ code: 'deu', data: new Uint8Array(fromB64(self.OCRDEU)) }], 1, { workerPath: libUrl('ocrw'), corePath: libUrl('core'), cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') OCR.say?.(m.progress); }, errorHandler: e => no(e) })]);
    self.OCRDEU = null; await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }); return w;
  } catch { OCR = null; throw new Error('lib'); }
})();
/* Nach dem Einlesen den Speicher wieder freigeben. */
const endOcr = async () => { const o = OCR; OCR = null; try { (await o)?.terminate(); } catch {} };

const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
/* Helle Schrift auf dunklen Balken umkehren, damit alles dunkel auf hell steht. Ein Schatten auf dem Blatt ist auch dunkel,
   seine Schrift aber noch dunkler, deshalb entscheidet je Fläche, ob die Schrift heller oder dunkler als ihr Grund ist. */
function lighten(c) {
  const q = 4, W = Math.max(8, Math.floor(c.width / q)), H = Math.max(8, Math.floor(c.height / q)), s = canvasOf(W, H), sx = s.getContext('2d', { willReadFrequently: true }); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, W, H);
  const sp = sx.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H), bg = new Uint8Array(W * H), R = 6, HB = 64; s.width = 0; for (let i = 0; i < g.length; i++) g[i] = sp[i * 4] * .3 + sp[i * 4 + 1] * .59 + sp[i * 4 + 2] * .11;
  /* Grund je Punkt: der mittlere Wert seiner Umgebung. Schrift bedeckt weniger als die Hälfte und fällt dabei heraus. */
  const hist = new Uint16Array(HB); for (let y = 0; y < H; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(H - 1, y + R); hist.fill(0); let n = 0; for (let x = -R; x < W + R; x++) { const a = x + R, b = x - R - 1; if (a < W) for (let v = y0; v <= y1; v++) { hist[g[v * W + a] >> 2]++; n++; } if (b >= 0) for (let v = y0; v <= y1; v++) { hist[g[v * W + b] >> 2]--; n--; } if (x < 0 || x >= W) continue; let k = 0, m = 0; while ((m += hist[k]) * 2 < n) k++; bg[y * W + x] = k * 4 + 2; } }
  /* An den Ecken eines Balkens gewinnt sonst das Papier. Hat ein Punkt die Farbe des Balkens nebenan, gehört er dazu. */
  const fix = []; for (let y = 6; y < H - 6; y++) for (let x = 6; x < W - 6; x++) { const j = y * W + x; if (bg[j] - g[j] < 20) continue; for (const d of [2, 4, 6]) { const b = [j - d, j + d, j - d * W, j + d * W, j - d * W - d, j - d * W + d, j + d * W - d, j + d * W + d].map(k => bg[k]).find(v => v < bg[j] - 15 && Math.abs(v - g[j]) < 14); if (b) { fix.push(j, b); break; } } } for (let i = 0; i < fix.length; i += 2) bg[fix[i]] = fix[i + 1];
  const T = 24, tw = Math.ceil(W / T), th = Math.ceil(H / T), top = new Uint8Array(tw * th), near = new Uint8Array(tw * th); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = (y / T | 0) * tw + (x / T | 0); if (bg[y * W + x] > top[t]) top[t] = bg[y * W + x]; }
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { let m = 0; for (let v = Math.max(0, y - 6); v <= Math.min(th - 1, y + 6); v++) for (let u = Math.max(0, x - 6); u <= Math.min(tw - 1, x + 6); u++) m = Math.max(m, top[v * tw + u]); near[y * tw + x] = m; }
  const dark = new Uint8Array(W * H), stack = []; let any = 0; for (let i = 0; i < dark.length; i++) { const n = near[((i / W | 0) / T | 0) * tw + (i % W / T | 0)]; if (n > 90 && bg[i] < n * .58) { dark[i] = 1; any++; } }
  c.ground = { W, H, bg }; if (any < dark.length * .002) return c;
  let flip = 0; for (let i = 0; i < dark.length; i++) if (dark[i] === 1) { const l = [i]; dark[i] = 2; stack.push(i); while (stack.length) { const j = stack.pop(), x = j % W; for (const k of [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (k >= 0 && k < dark.length && dark[k] === 1) { dark[k] = 2; stack.push(k); l.push(k); } } let up = 0, dn = 0; for (const j of l) { if (!dark[j - 2] || !dark[j + 2] || !dark[j - 2 * W] || !dark[j + 2 * W]) continue; const d = g[j] - bg[j]; if (d > 28 && d > .3 * (near[((j / W | 0) / T | 0) * tw + (j % W / T | 0)] - bg[j])) up++; else if (d < -18) dn++; } if (l.length < 150 || up <= dn * 1.5 || up < Math.max(25, l.length * .002)) for (const j of l) dark[j] = 0; else flip += l.length; }
  if (!flip) return c;
  const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let y = 0; y < c.height; y++) { const r = Math.min(H - 1, y * H / c.height | 0) * W; for (let u = 0; u < c.width; u++) { const j = r + Math.min(W - 1, u * W / c.width | 0); if (!dark[j]) continue; const i = (y * c.width + u) * 4, v = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11, n = near[((j / W | 0) / T | 0) * tw + (j % W / T | 0)]; p[i] = p[i + 1] = p[i + 2] = Math.max(0, n * (1 - Math.max(0, v - bg[j]) / Math.max(40, n - bg[j]))); } }
  for (let j = 0; j < dark.length; j++) if (dark[j]) bg[j] = near[((j / W | 0) / T | 0) * tw + (j % W / T | 0)];
  x.putImageData(d, 0, 0); return c;
}
/* Schatten und Papierton ausgleichen: jeden Punkt mit der Helligkeit seiner Umgebung vergleichen. */
function flatten(c) {
  const x = c.getContext('2d', { willReadFrequently: true }), k = 48, s = canvasOf(Math.max(2, c.width / k), Math.max(2, c.height / k)), b = canvasOf(c.width, c.height), sx = s.getContext('2d'), bx = b.getContext('2d', { willReadFrequently: true });
  sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, s.width, s.height); bx.imageSmoothingEnabled = true; bx.drawImage(s, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, q = bx.getImageData(0, 0, c.width, c.height).data;
  /* In farbigen Balken zählt die Farbe des Balkens als Grund, nicht das Gemisch mit dem Papier daneben. */
  const m = c.ground, W = c.width;
  for (let i = 0; i < p.length; i += 4) { const v = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11, n = i / 4, b0 = m ? m.bg[Math.min(m.H - 1, (n / W | 0) >> 2) * m.W + Math.min(m.W - 1, (n % W) >> 2)] : 255, a = q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11, g = b0 < a * .92 ? b0 : a, r = Math.min(255, Math.max(0, (v / Math.max(40, g) - .35) / .5 * 255)); p[i] = p[i + 1] = p[i + 2] = r; p[i + 3] = 255; }
  x.putImageData(d, 0, 0); b.width = s.width = 0; return c;
}
/* Tabellenlinien entfernen, sonst hält die Texterkennung ganze Zeilen für ein Bild. Weg kommt nur, was lang und dünn ist. */
function unline(c) {
  const x = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, d = x.getImageData(0, 0, W, H), p = d.data, L = Math.max(45, Math.round(Math.min(W, H) / 36)), TH = 9, b = new Uint8Array(W * H), kill = new Uint8Array(W * H); for (let i = 0; i < b.length; i++) b[i] = p[i * 4] < 150 ? 1 : 0;
  /* n Schritte zu je s Punkten, quer dazu t. Eine kleine Lücke darf die Linie haben. Wo sie dicker ist als sonst, berührt sie eine Ziffer, dort bleibt alles stehen. */
  const sweep = (rows, n, s, t) => { for (let r = 0; r < rows; r++) { let a = -1, last = -1; for (let i = 0; i <= n; i++) { const on = i < n && b[r * t + i * s]; if (on) { if (a < 0) a = i; last = i; } else if (a >= 0 && (i === n || i - last > 2)) { if (last - a >= L) { const U = [], V = []; for (let j = a; j <= last; j++) { const o = r * t + j * s; let u = 0, v = 0; if (b[o]) { while (u < TH && r - u - 1 >= 0 && b[o - (u + 1) * t]) u++; while (v < TH && r + v + 1 < rows && b[o + (v + 1) * t]) v++; } U.push(u); V.push(v); } const t0 = med(U.map((u, q) => u + V[q])); if (t0 < TH) for (let j = a; j <= last; j++) { const u = U[j - a], v = V[j - a], o = r * t + j * s; if (u + v <= t0 + 1) for (let k = -u - 1; k <= v + 1; k++) if (r + k >= 0 && r + k < rows) kill[o + k * t] = 1; } } a = -1; } } } };
  sweep(H, W, 1, W); sweep(W, H, W, 1); let n = 0; for (let i = 0; i < kill.length; i++) if (kill[i]) { p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 255; n++; } if (n) x.putImageData(d, 0, 0);
  c.clean = true; return c;
}
const turned = (c, a) => { const s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a)), o = canvasOf(c.width * k + c.height * s, c.width * s + c.height * k), x = o.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.translate(o.width / 2, o.height / 2); x.rotate(a); x.drawImage(c, -c.width / 2, -c.height / 2); return o; };
async function ocrPage(c, say, again, mode = '6') {
  const w = await loadOcr(); OCR.say = say; if (OCR.mode !== mode) { await w.setParameters({ tessedit_pageseg_mode: mode }); OCR.mode = mode; } const { data } = await w.recognize(c, {}, { blocks: true, text: false }), out = [], tilt = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) {
    const h = l.rowAttributes?.rowHeight || l.bbox.y1 - l.bbox.y0, g = l.baseline, k = g && g.x1 - g.x0 > 20 ? (g.y1 - g.y0) / (g.x1 - g.x0) : 0, ws = l.words.filter(o => o.text.trim() && o.confidence > 10);
    if (ws.length > 1 || l.bbox.x1 - l.bbox.x0 > 6 * h) tilt.push({ y: l.bbox.y1, k, w: l.bbox.x1 - l.bbox.x0 });
    for (const o of ws) out.push({ s: o.text, x: o.bbox.x0, x2: o.bbox.x1, y: g ? g.y0 + k * (o.bbox.x0 - g.x0) : l.bbox.y1, h: Math.min(h, 60) });
  }
  /* Deutlich schief aufgenommen: gerade drehen und noch einmal lesen. */
  const f = tiltOf(tilt); if (!again && out.length > 15 && Math.abs(f.k) > .03) { const t = turned(c, -Math.atan(f.k)); if (c.clean) unline(t); const r = await ocrPage(t, say, true, mode); t.width = 0; return r; }
  return ocrFix(straighten(out, f));
}
/* Lesbarer Text? Manche PDFs enthalten nur Bilder oder Schriften ohne Zuordnung. */
const readable = items => { const t = items.map(i => i.s).join(' '); return t.replace(/[^a-zäöü]/gi, '').length > 60 && (t.match(/[\wäöüÄÖÜß\s.,:;€%()/+*&-]/g) || []).length / t.length > .85 && /betrag|datum|saldo|konto|lohn|gehalt|steuer|netto|brutto|eur|summe|buchung/i.test(t); };
async function pdfPages(buf, { password, say, max = 40 }) {
  const lib = await loadPdf(), doc = await lib.getDocument({ data: new Uint8Array(buf.slice(0)), password, isEvalSupported: false, disableFontFace: true, useWasm: false, verbosity: 0 }).promise, pages = []; let seen = false;
  try {
    for (let n = 1; n <= Math.min(max, doc.numPages); n++) {
      const p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), t = await p.getTextContent();
      let l = t.items.filter(i => i.str?.trim()).map(i => { const m = lib.Util.transform(v.transform, i.transform); return { s: i.str, x: m[4], x2: m[4] + i.width, y: m[5], h: Math.hypot(m[2], m[3]) || i.height, up: Math.abs(m[1]) > Math.abs(m[0]) }; }).filter(i => !i.up);
      if (!readable(l) && (l.length < 25 || !/[a-zäöü]{4}/i.test(l.map(i => i.s).join(' ')) || pages.length < 1) && n <= 8) {
        const k = Math.min(3.2, 2300 / Math.min(v.width, v.height)), w = p.getViewport({ scale: k }), c = canvasOf(w.width, w.height); await p.render({ canvas: c, canvasContext: c.getContext('2d', { willReadFrequently: true }), viewport: w, background: '#fff' }).promise;
        const o = await ocrPage(unline(flatten(lighten(c))), f => say?.(n, doc.numPages, f)); c.width = 0; if (o.length > l.length) { l = o; seen = true; }
      }
      say?.(n, doc.numPages, 1); pages.push(l); p.cleanup();
    }
  } finally { doc.loadingTask?.destroy?.(); }
  return { pages, ocr: seen };
}
/* Ein Foto, mehrere Blicke: als ein Textblock, mit erkannter Aufteilung, jede Textstelle einzeln, mit und ohne Linien und Aufhellen.
   judge bewertet einen Durchgang. Geht einer auf, ist Schluss, sonst gewinnt der beste oder alle zusammen. */
async function photoPage(file, say, judge) {
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try {
    await img.decode(); const k = Math.min(2600 / Math.max(img.naturalWidth, img.naturalHeight) * 1.15, 2.4), made = {}; let turn = 0;
    const page = how => made[how] ||= (() => { let c = canvasOf(img.naturalWidth * k, img.naturalHeight * k); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); lighten(c); if (how !== 'roh') flatten(c); if (how === 'glatt') unline(c); if (turn) { const t = turned(c, turn * Math.PI / 2); t.clean = c.clean; c.width = 0; c = t; } return c; })(), drop = how => { if (made[how]) made[how].width = 0; delete made[how]; };
    const first = 'glatt', look = (how, mode, n) => ocrPage(page(how), f => say?.(n, n > 1 ? 3 : 1, f), false, mode); let l = await look(first, '6', 1);
    /* Quer oder auf dem Kopf fotografiert. */
    if (!readable(l)) for (const a of [1, 3, 2]) { const c = page(first), t = turned(c, a * Math.PI / 2), o = await ocrPage(t, f => say?.(1, 1, f), false, '4'); t.width = 0; if (readable(o)) { l = o; turn = a; for (const h in made) drop(h); break; } }
    const all = [l]; let best = judge ? judge([l]) : 100, pages = [l]; for (const [how, mode] of [['voll', '4'], [first, '4'], [first, '11'], ['roh', '6']]) { if (best >= 100) break; if (how === 'roh') { drop('voll'); drop('glatt'); } const o = await look(how, mode, all.length > 2 ? 3 : 2); all.push(o); if (how !== first) drop(how); for (const p of [[o], all.slice()]) { const s = judge(p); if (s > best) { best = s; pages = p; } } }
    /* Alles stimmt, nur der Monat fehlt: noch einmal nach verstreutem Text schauen, etwa in einer farbigen Kopfzeile. */
    let ym = null; if (best >= 100 && judge?.pay(l) && !judge.ym(pages)) { for (const o of all) ym ||= judge.ym([o]); if (!ym && all.length < 2) { const c = page(first), t = canvasOf(c.width, c.height * .36); t.getContext('2d').drawImage(c, 0, 0); ym = judge.ym([await ocrPage(t, null, false, '11')]); t.width = 0; } }
    for (const h in made) drop(h); return { pages, ocr: true, ym };
  } finally { URL.revokeObjectURL(url); }
}
/* Ergebnis: Liste gelesener Unterlagen. Wirft Fehler mit code: lib, passwort, art, leer. */
async function readFile(file, today, opt = {}) {
  /* Nur wo Gehalt draufsteht oder erwartet wird, lohnen sich weitere Durchgänge. */
  opt = { ...opt, same: true }; const pay = p => opt.want === 'lohn' || paywords(p.flat().map(i => i.s).join(' ')) >= 3, judge = p => pay(p) ? slipScore(readPages(p, today, opt)[0]) : 100; judge.pay = l => pay([l]); judge.ym = p => slipMonth(p.flatMap(toLines), today);
  const buf = await file.arrayBuffer(), h = new Uint8Array(buf.slice(0, 1024)), head = String.fromCharCode(...h), name = file.name || ''; let r = null, photo = false;
  if (head.includes('%PDF-')) { try { r = await pdfPages(buf, opt); } catch (e) { throw e.name === 'PasswordException' ? new Error('passwort') : e.message === 'lib' ? e : new Error('art'); } }
  else if (/^image\//.test(file.type) || /\.(jpe?g|png|heic|webp)$/i.test(name)) { photo = true; try { r = await photoPage(file, opt.say, judge); } catch (e) { throw e.message === 'lib' ? e : new Error('art'); } }
  else if (h.includes(0) && !(h[0] === 0xFF && h[1] === 0xFE)) throw new Error('art');
  else { const o = readCsv(decode(buf), today); if (!o) throw new Error('leer'); return [o]; }
  const l = readPages(r.pages, today, { ...opt, same: photo }); if (!l.length) throw new Error(r.ocr ? 'unscharf' : 'leer'); l.forEach(x => { x.ocr = r.ocr; if (x.kind === 'lohn' && !x.ym && r.ym) x.ym = r.ym; }); return l;
}
