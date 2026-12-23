/* Schutz. Ein zufälliger Schlüssel verschlüsselt Einträge, Belege und Zwischenstände (AES-GCM, 256 Bit).
   Code und Face ID geben nur diesen Schlüssel frei, deshalb lässt sich der Code ändern, ohne alles neu zu verschlüsseln.
   Gespeichert wird nie der Code selbst, sondern der damit verpackte Schlüssel. */
const LOCKKEY = 'monatsblick.schutz', ROUNDS = 600000;
const rndBytes = n => crypto.getRandomValues(new Uint8Array(n)), utf8 = s => new TextEncoder().encode(s), text8 = b => new TextDecoder().decode(b);
const b64 = buf => { const u = new Uint8Array(buf), out = []; for (let i = 0; i < u.length; i += 32768) out.push(String.fromCharCode(...u.subarray(i, i + 32768))); return btoa(out.join('')); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const aesKey = (raw, ext = false) => crypto.subtle.importKey('raw', raw, 'AES-GCM', ext, ['encrypt', 'decrypt']);
async function seal(key, data) { const iv = rndBytes(12); return { iv, buf: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data) }; }
const unseal = (key, x) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.iv }, key, x.buf);
async function sealText(key, text) { const x = await seal(key, utf8(text)); return JSON.stringify({ enc: 1, iv: b64(x.iv), d: b64(x.buf) }); }
const isSealed = text => text.startsWith('{"enc":1,');
async function openText(key, text) { const o = JSON.parse(text); return text8(await unseal(key, { iv: unb64(o.iv), buf: unb64(o.d) })); }

/* Viele Runden machen jedes Durchprobieren langsam. */
async function passBits(pass, salt, it) { const k = await crypto.subtle.importKey('raw', utf8(pass.normalize('NFC')), 'PBKDF2', false, ['deriveBits']); return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, k, 256); }
async function prfBits(out, salt) { const k = await crypto.subtle.importKey('raw', out, 'HKDF', false, ['deriveBits']); return crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: utf8('monatsblick') }, k, 256); }
async function wrapKey(bits, key) { const x = await seal(await aesKey(bits), await crypto.subtle.exportKey('raw', key)); return { iv: b64(x.iv), d: b64(x.buf) }; }
/* Falscher Code: Die Prüfsumme von AES-GCM passt nicht, das Ergebnis ist null. */
async function unwrapKey(bits, w) { try { return await aesKey(await unseal(await aesKey(bits), { iv: unb64(w.iv), buf: unb64(w.d) }), true); } catch { return null; } }

async function codePart(code, key, it = ROUNDS) { const salt = rndBytes(16); return { salt: b64(salt), it, num: /^\d+$/.test(code), n: code.length, ...await wrapKey(await passBits(code, salt, it), key) }; }
async function newLock(code, it) { const key = await aesKey(rndBytes(32), true); return { key, meta: { v: 1, after: 1, fails: 0, until: 0, face: null, code: await codePart(code, key, it) } }; }
const withCode = async (meta, code) => unwrapKey(await passBits(code, unb64(meta.code.salt), meta.code.it), meta.code);
const facePart = async (id, salt, out, key) => ({ id, salt, ...await wrapKey(await prfBits(out, unb64(salt)), key) });
const withFace = async (meta, out) => unwrapKey(await prfBits(out, unb64(meta.face.salt)), meta.face);
function codeError(c) {
  if (c.length < 6) return 'Nimm mindestens 6 Stellen.';
  if (new Set(c).size < 3 || '01234567890'.includes(c) || '09876543210'.includes(c)) return 'Dieser Code ist zu leicht zu erraten.';
  return '';
}
/* Ab dem fünften Fehlversuch wird die Pause jedes Mal doppelt so lang, höchstens 15 Minuten. */
const waitSeconds = fails => fails < 5 ? 0 : Math.min(900, 30 * 2 ** (fails - 5));

/* Sicherungsdatei mit eigenem Passwort. Sie verlässt das Gerät, deshalb reicht der kurze Code dafür nicht. */
async function backupKey(pass, salt = rndBytes(16), it = ROUNDS) { return { salt: b64(salt), it, key: b64(await passBits(pass, salt, it)) }; }
async function packBackup(bk, text) { const x = await seal(await aesKey(unb64(bk.key)), utf8(text)); return JSON.stringify({ app: 'monatsblick', verschluesselt: 1, salt: bk.salt, it: bk.it, iv: b64(x.iv), d: b64(x.buf) }); }
const isPacked = o => o?.app === 'monatsblick' && o.verschluesselt === 1;
async function openBackup(o, pass) {
  if (!Number.isInteger(o.it) || o.it < 1 || o.it > 5e6) return null;
  try { const bk = await backupKey(pass, unb64(o.salt), o.it); return { bk, text: text8(await unseal(await aesKey(unb64(bk.key)), { iv: unb64(o.iv), buf: unb64(o.d) })) }; } catch { return null; }
}
if (typeof module !== 'undefined') module.exports = { b64, unb64, seal, unseal, sealText, isSealed, openText, newLock, codePart, withCode, facePart, withFace, codeError, waitSeconds, backupKey, packBackup, isPacked, openBackup, rndBytes, ROUNDS };
