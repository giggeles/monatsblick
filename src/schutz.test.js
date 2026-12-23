const { test } = require('node:test'), a = require('node:assert/strict'), X = require('./schutz.js');
const IT = 1000;
test('Base64 hin und zurück, auch über Blockgrenzen', () => { for (const n of [0, 1, 32767, 32768, 100001]) { const u = X.rndBytes(Math.min(n, 65536)); a.deepEqual(X.unb64(X.b64(u)), u); } const big = new Uint8Array(100001).map((_, i) => i * 7); a.deepEqual(X.unb64(X.b64(big)), big); });
test('Text wird verschlüsselt und bleibt gleich', async () => {
  const { key } = await X.newLock('482915', IT), t = '{"note":"Gehalt 2.480 € für Köln 🙂"}', s = await X.sealText(key, t);
  a.ok(X.isSealed(s)); a.ok(!X.isSealed(t)); a.ok(!s.includes('Gehalt')); a.equal(await X.openText(key, s), t); a.notEqual(await X.sealText(key, t), s);
});
test('veränderte Daten fallen auf', async () => {
  const { key } = await X.newLock('482915', IT), o = JSON.parse(await X.sealText(key, 'abc')), u = X.unb64(o.d); u[0] ^= 1;
  await a.rejects(X.openText(key, JSON.stringify({ ...o, d: X.b64(u) })));
});
test('nur der richtige Code öffnet, auch nach einem Wechsel', async () => {
  const { key, meta } = await X.newLock('482915', IT), s = await X.sealText(key, 'geheim');
  a.equal(await X.withCode(meta, '482916'), null); a.equal(await X.openText(await X.withCode(meta, '482915'), s), 'geheim');
  a.ok(!JSON.stringify(meta).includes('482915')); a.deepEqual([meta.code.num, meta.code.n], [true, 6]);
  meta.code = await X.codePart('Zwirnköfferchen', key, IT);
  a.equal(await X.withCode(meta, '482915'), null); a.equal(await X.openText(await X.withCode(meta, 'Zwirnko\u0308fferchen'), s), 'geheim'); a.equal(meta.code.num, false);
});
test('Face ID gibt denselben Schlüssel frei', async () => {
  const { key, meta } = await X.newLock('482915', IT), out = X.rndBytes(32).buffer, s = await X.sealText(key, 'geheim');
  meta.face = await X.facePart('id', X.b64(X.rndBytes(32)), out, key);
  a.equal(await X.openText(await X.withFace(meta, out), s), 'geheim'); a.equal(await X.withFace(meta, X.rndBytes(32).buffer), null);
});
test('schwache Codes werden abgelehnt', () => { for (const c of ['', '12345', '111111', '121212', '123456', '987654']) a.ok(X.codeError(c), c); for (const c of ['482915', 'Nadelkissen']) a.equal(X.codeError(c), ''); });
test('Pausen nach Fehlversuchen', () => a.deepEqual([0, 4, 5, 6, 8, 20].map(X.waitSeconds), [0, 0, 30, 60, 240, 900]));
test('Sicherung mit Passwort', async () => {
  const bk = await X.backupKey('mein langes Passwort', undefined, IT), f = await X.packBackup(bk, '{"tx":["Miete"]}'), o = JSON.parse(f);
  a.ok(X.isPacked(o)); a.ok(!X.isPacked({ v: 1, tx: [] })); a.ok(!X.isPacked(null)); a.ok(!f.includes('Miete')); a.ok(!f.includes(bk.key));
  a.equal(await X.openBackup(o, 'falsch'), null); const r = await X.openBackup(o, 'mein langes Passwort'); a.equal(r.text, '{"tx":["Miete"]}'); a.deepEqual(r.bk, bk);
  a.equal(await X.openBackup({ ...o, it: 1e12 }, 'x'), null); a.equal(await X.openBackup({ ...o, d: 5 }, 'mein langes Passwort'), null);
});
test('Rundenzahl entspricht der OWASP-Empfehlung', () => a.ok(X.ROUNDS >= 600000));
