/* Belege liegen in der IndexedDB dieses Geräts, nicht im kleinen localStorage. In den Buchungen steht nur die Kennung. */
const DOCTYPES = ['image/jpeg', 'image/png', 'application/pdf'];
/* Ist die Sperre an, liegt der Inhalt verschlüsselt im Fach. Zu erkennen am Feld iv. */
const drawer = (name, st) => ({
  open() { return this.p ||= new Promise((ok, no) => { const q = indexedDB.open(name, 1); q.onupgradeneeded = () => q.result.createObjectStore(st); q.onsuccess = () => ok(q.result); q.onerror = () => { this.p = null; no(q.error); }; }); },
  async run(mode, fn) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction(st, mode), r = fn(t.objectStore(st)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); },
  async put(id, d) { if (LOCKED) throw new Error('gesperrt'); return this.set(id, DEK ? { ...d, ...await seal(DEK, d.buf) } : d); },
  async get(id) { const d = await this.peek(id); if (!d?.iv) return d; const { iv, ...x } = d; return { ...x, buf: await unseal(DEK, d) }; },
  set(id, d) { return this.run('readwrite', s => s.put(d, id)); },
  peek(id) { return this.run('readonly', s => s.get(id)); },
  all() { return this.run('readonly', s => s.getAll()); },
  keys() { return this.run('readonly', s => s.getAllKeys()); },
  del(ids) { return this.run('readwrite', s => { ids.forEach(i => s.delete(i)); }); },
  wipe() { return this.run('readwrite', s => s.clear()); }
});
/* Zwischenstände haben eine eigene Datenbank, damit das Aufräumen der Belege sie nie trifft. */
const docs = drawer('monatsblick', 'belege'), snaps = drawer('monatsblick-staende', 'staende');
/* Fotos verkleinern: lesbar bleiben sie, brauchen aber nur einen Bruchteil des Platzes. */
async function shrink(file) {
  if (file.type === 'application/pdf') return { type: file.type, buf: await file.arrayBuffer() };
  const url = URL.createObjectURL(file), img = new Image(); img.src = url;
  try {
    await img.decode(); const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .75)); return { type: 'image/jpeg', buf: await b.arrayBuffer() };
  } finally { URL.revokeObjectURL(url); }
}
const toB64 = buf => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(new Blob([buf])); });
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const docRefs = s => [...[...s.tx, ...s.tax.extra].flatMap(t => t.docs || []), ...Object.values(s.tax.years).flatMap(y => y.docs || [])];

/* ZIP ohne Kompression. Fotos und PDFs sind schon komprimiert. */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
  const now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, day = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  for (const [name, data] of files) {
    const n = enc.encode(name), d = typeof data === 'string' ? enc.encode(data) : new Uint8Array(data); let c = ~0; for (const b of d) c = CRC[(c ^ b) & 255] ^ c >>> 8; c = ~c >>> 0;
    const head = () => { const h = new DataView(new ArrayBuffer(26)); [[0, 20], [2, 0x800], [4, 0], [6, time], [8, day]].forEach(([o, x]) => h.setUint16(o, x, true)); h.setUint32(10, c, true); h.setUint32(14, d.length, true); h.setUint32(18, d.length, true); h.setUint16(22, n.length, true); return new Uint8Array(h.buffer); };
    const h = head(); parts.push(new Uint8Array([80, 75, 3, 4]), h, n, d);
    const e = new DataView(new ArrayBuffer(14)); e.setUint32(10, at, true); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), h, new Uint8Array(e.buffer), n); at += 30 + n.length + d.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, at, true);
  return new Blob([...parts, ...dir, new Uint8Array(z.buffer)], { type: 'application/zip' });
}
