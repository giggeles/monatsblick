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
/* Schatten und Papierton ausgleichen: jeden Punkt mit der Helligkeit seiner Umgebung vergleichen. */
function flatten(c) {
  const x = c.getContext('2d', { willReadFrequently: true }), k = 48, s = canvasOf(Math.max(2, c.width / k), Math.max(2, c.height / k)), b = canvasOf(c.width, c.height), sx = s.getContext('2d'), bx = b.getContext('2d', { willReadFrequently: true });
  sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, s.width, s.height); bx.imageSmoothingEnabled = true; bx.drawImage(s, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, q = bx.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < p.length; i += 4) { const v = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11, g = q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11, r = Math.min(255, Math.max(0, (v / Math.max(40, g) - .35) / .5 * 255)); p[i] = p[i + 1] = p[i + 2] = r; p[i + 3] = 255; }
  x.putImageData(d, 0, 0); b.width = s.width = 0; return c;
}
const turned = (c, a) => { const s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a)), o = canvasOf(c.width * k + c.height * s, c.width * s + c.height * k), x = o.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.translate(o.width / 2, o.height / 2); x.rotate(a); x.drawImage(c, -c.width / 2, -c.height / 2); return o; };
async function ocrPage(c, say, again) {
  const w = await loadOcr(); OCR.say = say; const { data } = await w.recognize(c, {}, { blocks: true, text: false }), out = [], tilt = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) {
    const h = l.rowAttributes?.rowHeight || l.bbox.y1 - l.bbox.y0, g = l.baseline, k = g && g.x1 - g.x0 > 20 ? (g.y1 - g.y0) / (g.x1 - g.x0) : 0, ws = l.words.filter(o => o.text.trim() && o.confidence > 10);
    if (ws.length > 1 || l.bbox.x1 - l.bbox.x0 > 6 * h) tilt.push({ y: l.bbox.y1, k, w: l.bbox.x1 - l.bbox.x0 });
    for (const o of ws) out.push({ s: o.text, x: o.bbox.x0, x2: o.bbox.x1, y: g ? g.y0 + k * (o.bbox.x0 - g.x0) : l.bbox.y1, h: Math.min(h, 60) });
  }
  /* Deutlich schief aufgenommen: gerade drehen und noch einmal lesen. */
  const f = tiltOf(tilt); if (!again && out.length > 15 && Math.abs(f.k) > .03) { const t = turned(c, -Math.atan(f.k)), r = await ocrPage(t, say, true); t.width = 0; return r; }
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
        const o = await ocrPage(flatten(c), f => say?.(n, doc.numPages, f)); c.width = 0; if (o.length > l.length) { l = o; seen = true; }
      }
      say?.(n, doc.numPages, 1); pages.push(l); p.cleanup();
    }
  } finally { doc.loadingTask?.destroy?.(); }
  return { pages, ocr: seen };
}
async function photoPage(file, say) {
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try {
    await img.decode(); const k = Math.min(2600 / Math.max(img.naturalWidth, img.naturalHeight) * 1.15, 2.4), c = canvasOf(img.naturalWidth * k, img.naturalHeight * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    flatten(c); let l = await ocrPage(c, f => say?.(1, 1, f));
    /* Quer oder auf dem Kopf fotografiert. */
    for (const a of [1, 3, 2]) { if (readable(l)) break; const t = turned(c, a * Math.PI / 2), o = await ocrPage(t, f => say?.(1, 1, f)); t.width = 0; if (readable(o)) l = o; }
    c.width = 0; return { pages: [l], ocr: true };
  } finally { URL.revokeObjectURL(url); }
}
/* Ergebnis: Liste gelesener Unterlagen. Wirft Fehler mit code: lib, passwort, art, leer. */
async function readFile(file, today, opt = {}) {
  const buf = await file.arrayBuffer(), h = new Uint8Array(buf.slice(0, 1024)), head = String.fromCharCode(...h), name = file.name || ''; let r = null;
  if (head.includes('%PDF-')) { try { r = await pdfPages(buf, opt); } catch (e) { throw e.name === 'PasswordException' ? new Error('passwort') : e.message === 'lib' ? e : new Error('art'); } }
  else if (/^image\//.test(file.type) || /\.(jpe?g|png|heic|webp)$/i.test(name)) { try { r = await photoPage(file, opt.say); } catch (e) { throw e.message === 'lib' ? e : new Error('art'); } }
  else if (h.includes(0) && !(h[0] === 0xFF && h[1] === 0xFE)) throw new Error('art');
  else { const o = readCsv(decode(buf), today); if (!o) throw new Error('leer'); return [o]; }
  const l = readPages(r.pages, today); if (!l.length) throw new Error(r.ocr ? 'unscharf' : 'leer'); l.forEach(x => { x.ocr = r.ocr; }); return l;
}
