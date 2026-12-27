/* Testlabor für Gehaltsabrechnungen. Alles darin ist erfunden.
   node labor/labor.js bilder                 Vorlagen zeichnen und Handyfotos daraus machen
   node labor/labor.js lesen [muster] [teil/von]   jedes Bild in der echten App einlesen und mit den richtigen Werten vergleichen
   node labor/labor.js pruefen [muster] [text]  nur die Auswertung wiederholen, mit text auch die gelesenen Zeilen zeigen
   Bilder und Ergebnisse liegen in LABOR (Standard /tmp/labor), nicht im Repo. */
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { chromium } = require(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/playwright');
const V = require('./vorlagen.js'), DIR = process.env.LABOR || '/tmp/labor', DOCS = process.env.DOCS || path.join(__dirname, '../docs'), [cmd, filter = '', part = '1/1'] = process.argv.slice(2);
const KEYS = ['ym', 'gross', 'lst', 'soli', 'kist', 'kv', 'rv', 'av', 'pv', 'net', 'out'], zero = new Set(['lst', 'soli', 'kist', 'kv', 'rv', 'av', 'pv']);
/* Eine fehlende Abgabe und eine Abgabe von null sind dasselbe. */
function compare(o, w) {
  if (!o) return ['nichts erkannt']; if (o.kind !== 'lohn') return [`als ${o.kind} gelesen`];
  const bad = KEYS.filter(k => k in w && (zero.has(k) ? (o[k] || 0) !== w[k] : o[k] !== w[k])).map(k => `${k} ${o[k]} statt ${w[k]}`);
  if (w.extra && JSON.stringify(o.extra.map(x => [x.k, x.v])) !== JSON.stringify(w.extra)) bad.push(`Zulagen ${JSON.stringify(o.extra.map(x => [x.k, x.v]))} statt ${JSON.stringify(w.extra)}`); return bad;
}
async function draw() {
  for (const d of ['seiten', 'bilder', 'erg']) fs.mkdirSync(path.join(DIR, d), { recursive: true });
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 3 }), l = Object.entries(V);
  await Promise.all([0, 1, 2].map(async i => { const p = await c.newPage(); for (const [n, v] of l.filter((_, k) => k % 3 === i)) { await p.setContent(v.html); await p.screenshot({ path: path.join(DIR, 'seiten', n + '.png'), clip: { x: 0, y: 0, width: 794, height: 1123 } }); } })); await b.close();
  console.log(execFileSync('python3', ['-I', path.join(__dirname, 'bilder.py'), path.join(DIR, 'seiten'), path.join(DIR, 'bilder')]).toString().trim());
}
async function read() {
  const [t, n] = part.split('/').map(Number), mt = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript' }, own = path.join(DIR, 'eigene');
  const srv = http.createServer((q, r) => { const f = path.join(DOCS, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', mt[f.split('.').pop()] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0); const port = srv.address().port;
  /* Eigene Bilder mit ihren richtigen Werten: name.jpg und name.json im Ordner eigene. */
  const l = [...fs.readdirSync(path.join(DIR, 'bilder')).map(f => ({ f, p: path.join(DIR, 'bilder', f), w: V[f.split('.')[0]]?.want })), ...(fs.existsSync(own) ? fs.readdirSync(own).filter(f => f.endsWith('.jpg')).map(f => ({ f, p: path.join(own, f), w: JSON.parse(fs.readFileSync(path.join(own, f.replace(/\.jpg$/, '.json')))) })) : [])].filter(x => x.w && new RegExp(filter).test(x.f)).filter((_, i) => i % n === t - 1);
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' }), p = await c.newPage(); await p.clock.setFixedTime(new Date('2026-12-28T00:10:00+01:00')); await p.goto(`http://localhost:${port}/`); let good = 0;
  await p.evaluate(() => { const r = readPages; readPages = (l, ...a) => { window.RAW = l; return r(l, ...a); }; });
  for (const x of l) {
    const r = await p.evaluate(async d => { const f = new File([Uint8Array.from(atob(d), c => c.charCodeAt(0))], 'x.jpg', { type: 'image/jpeg' }), t = performance.now(); let o = null, e = ''; try { o = (await readFile(f, today(), { want: 'lohn' }))[0]; } catch (z) { e = z.message; } return { o, e, ms: performance.now() - t, raw: window.RAW }; }, fs.readFileSync(x.p).toString('base64'));
    const bad = compare(r.o, x.w); if (!bad.length) good++; fs.writeFileSync(path.join(DIR, 'erg', x.f + '.json'), JSON.stringify({ ...r, bad, w: x.w })); console.log(`${bad.length ? 'FEHLT' : 'gut  '} ${x.f.padEnd(28)} ${(r.ms / 1000).toFixed(1).padStart(5)} s  ${r.e} ${bad.join(', ')}`);
  }
  console.log(`${good} von ${l.length} vollständig richtig`); await b.close(); srv.close();
}
/* Nur die Auswertung noch einmal, ohne Texterkennung: schnell, wenn sich nur lohn.js ändert. */
function again() {
  const L = require('../src/lohn.js'), d = path.join(DIR, 'erg'); let good = 0, n = 0;
  for (const f of fs.readdirSync(d).filter(f => new RegExp(filter).test(f))) { const x = JSON.parse(fs.readFileSync(path.join(d, f))); if (!x.raw) continue; n++; const o = L.readPages(x.raw, '2026-12-28', { want: 'lohn' })[0], bad = compare(o, x.w); if (bad.length) console.log('FEHLT', f.replace('.jpg.json', '').padEnd(24), bad.join(', ')); else good++; if (part === 'text') console.log(toLines(x.raw[0]).map(l => '   ' + l.t).join('\n')); }
  console.log(`${good} von ${n} vollständig richtig`);
}
Promise.resolve().then(() => ({ bilder: draw, lesen: read, pruefen: again })[cmd]?.()).catch(e => { console.error(e); process.exit(1); });
