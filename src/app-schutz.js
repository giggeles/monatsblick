/* Sperre, Face ID, Abdeckung und Zwischenstände. DEK ist der Schlüssel im Arbeitsspeicher, LOCKED heißt: Er fehlt gerade. */
const lockMeta = () => { try { return JSON.parse(localStorage.getItem(LOCKKEY)); } catch { return null; } };
const setMeta = m => localStorage.setItem(LOCKKEY, JSON.stringify(m)), patchMeta = o => setMeta({ ...lockMeta(), ...o });
const bio = () => isIOS ? 'Face ID' : /Mac/.test(navigator.userAgent) ? 'Touch ID' : 'Fingerabdruck';
let DEK = null, LOCKED = false, FACEOK = false, FACEBUSY = false, DRAFT = null, HID = 0, HOLD = 0, TOUCHED = Date.now(), ASK = null, PACK = null, PASS = null, NEXT = null, WRITING = null, SNAPDAY = '', HASSNAPS = false, NEWFACE = null;

/* Beim Speichern zählt immer der neueste Stand. Ist die Sperre inzwischen aus oder alles gelöscht, wird nichts Altes mehr geschrieben. */
async function flush() {
  try { while (NEXT !== null) { const text = NEXT, k = DEK; NEXT = null; const x = await sealText(k, text); if (DEK === k) store(x); } }
  catch { toast('Speichern hat nicht geklappt. Prüfe den freien Speicher auf dem Handy.'); } finally { WRITING = null; }
}
/* Belege und Zwischenstände ver- oder entschlüsseln. Bricht das ab, geht es beim nächsten Öffnen weiter. */
async function convert(on, key) {
  for (const box of [docs, snaps]) for (const id of await box.keys()) {
    const d = await box.peek(id); if (!d || !!d.iv === on) continue;
    if (on) await box.set(id, { ...d, ...await seal(key, d.buf) }); else { const { iv, ...x } = d; await box.set(id, { ...x, buf: await unseal(key, d) }); }
  }
}
async function lockOn(code) {
  const { meta, key } = await newLock(code); setMeta(meta); DEK = key; save(); await WRITING;
  try { const bad = localStorage.getItem(KEY + '.defekt'); if (bad && !isSealed(bad)) localStorage.setItem(KEY + '.defekt', await sealText(key, bad)); } catch {}
  await convert(true, key).catch(() => {});
}
async function lockOff() {
  const key = DEK; await WRITING; await convert(false, key);
  const bad = localStorage.getItem(KEY + '.defekt'); if (bad && isSealed(bad)) try { localStorage.setItem(KEY + '.defekt', await openText(key, bad)); } catch {}
  localStorage.setItem(KEY, JSON.stringify(S)); localStorage.removeItem(LOCKKEY); DEK = null; NEXT = null;
}
async function lock() {
  if (!DEK || LOCKED) return;
  const f = $('#entry'), key = DEK, d = !TEST && f && F && ['new', 'extra'].includes(F.mode) ? JSON.stringify({ ...F, note: f.note.value, amount: parseAmount(f.amount.value), date: f.date.value, cat: f.cat?.value || '', freq: f.freq?.value || '', acc: f.acc?.value || '', taxk: f.taxk?.value, backv: f.back?.checked, refv: f.ref?.checked, ofv: f.of?.value, bon: $('#bonD') && bonusDraft(f), q: $('#q')?.value || '' }) : null;
  LOCKED = true; await WRITING; DRAFT = d && await sealText(key, d);
  DEK = null; NEXT = null; TEST = null; adopt(freshState()); undo = null; READY = null; DOCCB = null; ASK = null; PASS = null; UI = freshUI();
  for (const x of $$('dialog')) if (x.open) x.close(); D().innerHTML = ''; $('#view img').removeAttribute('src'); F = null; $('#toast').hidden = true; $('#toast').innerHTML = ''; render(); scrollTo(0, 0);
}
async function unlock(key) {
  const raw = localStorage.getItem(KEY); let text = raw; if (raw && isSealed(raw)) try { text = await openText(key, raw); } catch {}
  if (lockMeta().fails) patchMeta({ fails: 0, until: 0 });
  DEK = key; LOCKED = false; TOUCHED = Date.now(); if (D().open) close(); S = readState(text, raw); hideStart(); if (raw && !isSealed(raw)) save();
  begin(); convert(true, key).catch(() => {});
  if (DRAFT) { try { const o = JSON.parse(await openText(key, DRAFT)), pics = o.docs; entry(o); const f = $('#entry'); if (o.q && $('#q')) $('#q').value = o.q; F.touched = o.touched; F.docs = pics || []; if (o.taxk) f.taxk.value = o.taxk; if (f.back) f.back.checked = o.backv; if (o.refv && f.ref) { f.ref.checked = true; ofDraw(); if (F.touched.of && f.of) f.of.value = o.ofv; } taxSync(); drawDocs(); } catch {} DRAFT = null; }
}
/* Prüft den Code und merkt sich Fehlversuche, auch über einen Neustart hinweg. */
async function tryCode(f, code) {
  const m = lockMeta(), wait = Math.ceil((m.until - Date.now()) / 1000), b = $('.btn:not([type])', f); if (f.dataset.busy) return null;
  if (wait > 0) { f.code.value = ''; showErr(f, `Zu viele Versuche. Warte noch ${wait > 90 ? `${Math.ceil(wait / 60)} Minuten` : `${wait} Sekunden`}.`); return null; }
  if (!code) { showErr(f, 'Gib deinen Code ein.'); return null; }
  f.dataset.busy = 1; b.disabled = true; const key = await withCode(m, code); delete f.dataset.busy; b.disabled = false;
  if (key) { patchMeta({ fails: 0, until: 0 }); return key; }
  const fails = m.fails + 1, s = waitSeconds(fails); patchMeta({ fails, until: s ? Date.now() + s * 1000 : 0 }); f.code.value = '';
  showErr(f, `Der Code stimmt nicht.${s ? ` Nächster Versuch in ${s < 90 ? `${s} Sekunden` : `${s / 60} Minuten`}.` : ''}`); return null;
}

/* ---- Face ID: ein Passkey, dessen Geheimnis (PRF) den Schlüssel freigibt. Es entsteht keine Verbindung ins Netz. ---- */
async function faceAsk(p) {
  FACEBUSY = true;
  try {
    const c = await navigator.credentials.get({ publicKey: { challenge: rndBytes(32), timeout: 60000, userVerification: 'required', allowCredentials: [{ type: 'public-key', id: unb64(p.id), transports: ['internal'] }], extensions: { prf: { eval: { first: unb64(p.salt) } } } } });
    const out = c.getClientExtensionResults().prf?.results?.first; if (!out) throw Object.assign(new Error(), { name: 'KeinPRF' }); return out;
  } finally { FACEBUSY = false; }
}
async function faceNew() {
  FACEBUSY = true;
  try {
    const c = await navigator.credentials.create({ publicKey: { challenge: rndBytes(32), timeout: 60000, rp: { name: 'Monatsblick' }, user: { id: rndBytes(16), name: 'Monatsblick', displayName: 'Monatsblick' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', userVerification: 'required' }, extensions: { prf: {} } } });
    if (!c.getClientExtensionResults().prf?.enabled) throw Object.assign(new Error(), { name: 'KeinPRF' });
    return { id: b64(c.rawId), salt: b64(rndBytes(32)) };
  } finally { FACEBUSY = false; }
}
async function faceOpen(auto) {
  const m = lockMeta(); if (!LOCKED || FACEBUSY || !m?.face) return;
  try { const key = await withFace(m, await faceAsk(m.face)); if (!key) throw new Error(); if (LOCKED) await unlock(key); }
  catch { const f = $('#lockF'); if (!auto && f) showErr(f, `${bio()} hat nicht geklappt. Nimm deinen Code.`); }
}
const faceFail = e => { const p = $('#faceErr'); if (p) { p.textContent = e.name === 'KeinPRF' ? `Dieses Gerät kann ${bio()} für die Verschlüsselung nicht nutzen. Dein Code funktioniert weiter.` : `${bio()} hat nicht geklappt (${e.name}). Dein Code funktioniert weiter.`; p.hidden = false; } };

/* ---- Ansichten ---- */
function vLock() {
  const m = lockMeta(), c = m.code, inp = `<input name="code" type="password" ${c.num ? 'inputmode="numeric"' : ''} autocomplete="off" enterkeyhint="go" aria-label="Code">`;
  return `<div class="hello lock">${panel(`${logo()}<h1>Gesperrt</h1><p>Deine Daten sind verschlüsselt.</p>`)}
  <section>${m.face ? `<button class="btn" data-a="face-open" style="margin-top:4px">Mit ${bio()} öffnen</button>` : ''}<form id="lockF" novalidate><label><span>Code</span>${inp}</label><p class="err" role="alert" hidden></p><button class="btn${m.face ? ' sec' : ''}">Öffnen</button></form><button class="link" data-a="lock-lost">Code vergessen?</button></section></div>`;
}
const codeIn = (n, t, num) => `<label><span>${t}</span><input class="code" name="${n}" type="password" ${num ? 'inputmode="numeric"' : ''} autocomplete="off"></label>`;
function lockSheet(change) {
  F = { change }; sheet(change ? 'Neuer Code' : 'Code festlegen', `<form id="codeF" class="f" novalidate><p class="sub">Mindestens 6 Stellen. Mit Buchstaben wird er deutlich sicherer.</p><div class="seg"><button type="button" data-a="lock-kind" data-v="" aria-pressed="true">Nur Zahlen</button><button type="button" data-a="lock-kind" data-v="1" aria-pressed="false">Mit Buchstaben</button></div>
  ${codeIn('code', 'Code', 1)}${codeIn('again', 'Code wiederholen', 1)}<p class="sub gap">Merk ihn dir gut. Vergisst du ihn, kommst du nur mit einer Sicherung wieder an deine Daten.</p>${ERR}<button class="btn">Speichern</button></form>`);
}
function askCode(title, text, then) {
  const m = lockMeta(); ASK = then;
  sheet(title, `<form id="askF" class="f" novalidate><p class="sub">${text}</p>${codeIn('code', 'Dein jetziger Code', m.code.num)}${ERR}<button class="btn">Weiter</button>${m.face ? `<button type="button" class="btn sec" data-a="face-ask">Mit ${bio()} bestätigen</button>` : ''}</form>`);
}
function lockDone() {
  const st = S.settings, old = !st.lastBackup || daysBetween(st.lastBackup, today()) >= 14;
  sheet('Die Sperre ist an', `<p class="sub">Die App sperrt sich, sobald du sie länger als eine Minute verlässt. Die Zeit änderst du in den Einstellungen.</p>${FACEOK ? `<button class="btn" data-a="face-set">${bio()} einschalten</button>` : ''}${old ? '<p class="sub gap">Speichere jetzt eine Sicherung, falls du den Code einmal vergisst.</p><button class="btn sec" data-a="export">Sicherung speichern</button>' : ''}`);
}
function faceSheet() {
  sheet(`${bio()} einschalten`, NEWFACE ? `<p class="sub">Fast fertig. Bestätige einmal, damit die App prüfen kann, ob das Öffnen klappt.</p>${ERR.replace('class="err"', 'class="err" id="faceErr"')}<button class="btn" data-a="face-test">Jetzt prüfen</button>`
    : `<p class="sub">${isIOS ? 'Dein iPhone legt dafür einen Passkey mit dem Namen „Monatsblick“ im Schlüsselbund an. Er enthält keine Finanzdaten.' : 'Dein Gerät legt dafür einen Passkey mit dem Namen „Monatsblick“ an. Er enthält keine Finanzdaten.'} Dein Code bleibt gültig.</p>${ERR.replace('class="err"', 'class="err" id="faceErr"')}<button class="btn" data-a="face-new">Weiter</button>`);
}
function lockSettings() {
  if (PREVIEW) return '';
  const m = DEK && lockMeta();
  return `${m ? `<p class="sub">Deine Einträge und Belege sind auf diesem Gerät verschlüsselt.</p><label><span>Sperren nach dem Verlassen</span><select id="lockAfter">${[[1, 'nach 1 Minute'], [5, 'nach 5 Minuten'], [15, 'nach 15 Minuten']].map(([v, t]) => `<option value="${v}" ${v === m.after ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  ${m.face ? `<button class="btn sec" data-a="face-off">${bio()} ausschalten</button>` : FACEOK ? `<button class="btn sec" data-a="face-set">${bio()} einschalten</button>` : ''}<button class="btn sec" data-a="lock-now">Jetzt sperren</button><button class="btn sec" data-a="lock-change">Code ändern</button><button class="btn del" data-a="lock-off">Sperre ausschalten</button>`
    : '<p class="sub">Mit einem Code verschlüsselt die App deine Einträge und Belege auf diesem Gerät. Ohne Code kann sie niemand öffnen.</p><button class="btn" data-a="lock-set">Code festlegen</button>'}`;
}
/* Passwort der Sicherung: einmal festlegen, danach schützt es jede weitere Datei von selbst. */
function passSheet(change) {
  PASS = change ? 'change' : 'export';
  sheet(change ? 'Neues Passwort' : 'Passwort für Sicherungen', `<form id="passF" class="f" novalidate><p class="sub">${change ? 'Es gilt für alle neuen Sicherungen. Ältere Dateien öffnest du weiter mit dem alten Passwort.' : 'Die Datei verlässt dein Handy, deshalb wird sie verschlüsselt. Du legst das Passwort nur einmal fest.'}</p><label><span>Passwort, mindestens 10 Zeichen</span><input name="pass" type="password" autocomplete="new-password"></label><label><span>Passwort wiederholen</span><input name="again" type="password" autocomplete="new-password"></label><p class="sub gap">Bewahre es außerhalb dieser App auf, zum Beispiel in deiner Passwörter-App. Ohne Passwort lässt sich die Datei nicht öffnen.</p>${ERR}<button class="btn">${change ? 'Speichern' : 'Weiter'}</button></form>`);
}
const openSheet = () => sheet('Sicherung öffnen', `<form id="openF" class="f" novalidate><p class="sub">Diese Datei ist verschlüsselt.</p><label><span>Passwort der Sicherung</span><input name="pass" type="password" autocomplete="off"></label>${ERR}<button class="btn">Öffnen</button></form>`);

/* ---- Zwischenstände: täglich beim ersten Öffnen, die letzten 14 bleiben ---- */
async function snap(force) {
  const day = today(); if (LOCKED || PREVIEW || TEST || !S.settings.onboarded || S.settings.demo || (!force && SNAPDAY === day)) return;
  SNAPDAY = day; const buf = utf8(JSON.stringify(S)).buffer, refs = docRefs(S).map(d => d.id), n = new Date();
  try {
    const keys = await snaps.keys(); if (!force && keys.some(k => k.startsWith(day))) return;
    await snaps.put(`${day} ${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`, { refs, buf });
    const all = (await snaps.keys()).sort(); if (all.length > 14) await snaps.del(all.slice(0, -14)); HASSNAPS = true;
  } catch { SNAPDAY = ''; }
}
/* Beim Prüfen gelten kurz die Kategorien des alten Stands, danach wieder die eigenen. */
const snapState = async k => { const raw = JSON.parse(text8((await snaps.get(k)).buf)); try { return checkBackup(raw); } finally { useCats(S.cats); } };
async function snapSheet() {
  const l = []; for (const k of (await snaps.keys().catch(() => [])).sort().reverse()) try { l.push([k, await snapState(k)]); } catch {}
  sheet('Frühere Stände', l.length ? `<p class="sub">Die App merkt sich jeden Tag beim ersten Öffnen, wie alles aussah. Tippe auf den Stand, den du zurückholen willst.</p><ul class="list">${l.map(([k, o]) => `<li><button class="row" data-a="snap-load" data-v="${esc(k)}">${tile('rec')}<span class="m"><b>${dLong(k.slice(0, 10))}</b><small>${k.slice(11, 16)} Uhr, ${o.tx.length === 1 ? '1 Buchung' : `${o.tx.length} Buchungen`}</small></span></button></li>`).join('')}</ul>` : '<p class="empty">Noch gibt es keinen früheren Stand. Der erste entsteht morgen beim Öffnen.</p>');
}

/* ---- Abdecken und automatisch sperren ---- */
const cover = on => document.documentElement.classList.toggle('zu', on && !LOCKED && !FACEBUSY && S.settings.onboarded);
const hold = () => { HOLD = Date.now() + 6e5; };
/* Auch das Fenster von Face ID kann die App kurz verdecken. Das zählt nicht, sonst käme die Abfrage nach „Abbrechen“ immer wieder. */
function leave() { if (FACEBUSY) return; HID ||= Date.now(); cover(true); }
async function back() {
  if (document.hidden) return;
  const away = HID ? Date.now() - HID : 0, m = DEK && lockMeta(); HID = 0; TOUCHED = Date.now();
  /* Kamera, Dateiauswahl und Teilen-Menü zählen nicht als Verlassen, solange sie nicht länger als zehn Minuten offen sind. */
  if (m && away > (Date.now() < HOLD ? 6e5 : m.after * 6e4)) await lock();
  if (away && Date.now() >= HOLD) hideAgain();
  HOLD = 0; cover(false); if (!LOCKED) wake(); else if (away) faceOpen(true);
}
document.addEventListener('visibilitychange', () => document.hidden ? leave() : back());
addEventListener('pagehide', leave); addEventListener('pageshow', e => { if (e.persisted) back(); });
/* iOS macht das Bild für die App-Übersicht früh. „blur“ kommt dort vor „hidden“, stört aber, solange ein Feld offen ist. */
if (/iPhone|iPad/.test(navigator.userAgent)) { addEventListener('blur', () => { if (!/^(INPUT|SELECT)$/.test(document.activeElement?.tagName)) cover(true); }); addEventListener('focus', () => { if (!document.hidden && !HID) cover(false); }); }
for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => { TOUCHED = Date.now(); if (!document.hidden) cover(false); }, true);
/* Bleibt die App offen liegen, sperrt sie sich auch ohne Verlassen, frühestens nach fünf Minuten. */
setInterval(() => { const m = DEK && !document.hidden && lockMeta(); if (m && Date.now() - TOUCHED > Math.max(5, m.after) * 6e4) lock(); }, 2e4);

const A_LOCK = {
  'lock-set': () => lockSheet(), 'lock-kind': v => { $$('#codeF .code').forEach(i => { i.inputMode = v ? 'text' : 'numeric'; }); $$('#codeF .seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('#codeF').code.focus(); },
  'lock-now': async () => { close(); await lock(); },
  'lock-change': () => askCode('Code ändern', 'Bestätige zuerst, dass du es bist.', () => lockSheet(true)),
  'lock-off': () => askCode('Sperre ausschalten', 'Danach liegen deine Daten unverschlüsselt auf diesem Gerät, und jeder mit deinem entsperrten Handy kann sie sehen.', async () => { sheet('Einen Moment', '<p class="sub">Die App entschlüsselt deine Daten.</p>'); try { await lockOff(); close(); render(); toast('Die Sperre ist aus'); } catch { sheet('Das hat nicht geklappt', '<p class="sub">Ein Beleg ließ sich nicht entschlüsseln. Die Sperre bleibt an, deine Daten sind unverändert.</p>'); } }),
  'lock-lost': () => sheet('Code vergessen', `<p class="sub">Ohne ${lockMeta().face ? `Code oder ${bio()}` : 'Code'} kann niemand diese Daten lesen, auch du nicht. Mit einer Sicherung kannst du neu anfangen und sie laden.</p><button class="btn del" data-a="wipe">Alles löschen und neu anfangen</button>`),
  'face-open': () => faceOpen(false), 'face-set': () => { NEWFACE = null; faceSheet(); },
  'face-new': async () => { try { NEWFACE = await faceNew(); faceSheet(); } catch (e) { faceFail(e); } },
  'face-test': async () => { const p = NEWFACE; try { const out = await faceAsk(p); if (!DEK) return; patchMeta({ face: await facePart(p.id, p.salt, out, DEK) }); NEWFACE = null; close(); render(); toast(`Ab jetzt öffnest du mit ${bio()}`); } catch (e) { faceFail(e); } },
  'face-off': () => { patchMeta({ face: null }); settingsSheet('sperre'); toast(isIOS ? 'Aus. Den Passkey kannst du in der Passwörter-App löschen' : 'Ausgeschaltet'); },
  'face-ask': async () => { const m = lockMeta(), then = ASK, f = $('#askF'); try { if (!await withFace(m, await faceAsk(m.face))) throw new Error(); ASK = null; then?.(); } catch { if (f.isConnected) showErr(f, `${bio()} hat nicht geklappt. Nimm deinen Code.`); } },
  'pass-change': () => passSheet(true), snaps: snapSheet,
  'snap-load': async v => { let o; try { o = await snapState(v); } catch { return toast('Dieser Stand lässt sich nicht lesen.'); } await snap(true); close(); change(`Stand vom ${dLong(v.slice(0, 10))} geladen`, () => { const { bk, lastBackup } = S.settings; adopt(o); Object.assign(S.settings, { bk: bk || o.settings.bk, lastBackup: lastBackup || o.settings.lastBackup }); }); }
};
const SUB_LOCK = {
  lockF: async f => { const key = await tryCode(f, f.code.value); if (key && LOCKED) await unlock(key); },
  askF: async f => { const then = ASK; if (await tryCode(f, f.code.value) && ASK === then) { ASK = null; then?.(); } },
  codeF: async f => {
    const c = f.code.value, bad = codeError(c), again = F.change; if (bad) return showErr(f, bad); if (c !== f.again.value) return showErr(f, 'Die beiden Eingaben sind verschieden.');
    const b = $('.btn:not([type])', f); if (b.disabled) return; b.disabled = true; b.textContent = 'Wird verschlüsselt …';
    try { if (again) { patchMeta({ code: await codePart(c, DEK) }); close(); toast('Der neue Code gilt ab jetzt'); } else { await lockOn(c); render(); lockDone(); } } catch { b.disabled = false; b.textContent = 'Speichern'; showErr(f, 'Das hat nicht geklappt. Prüfe den freien Speicher auf dem Handy.'); }
  },
  passF: async f => {
    const p = f.pass.value, then = PASS; if (p.length < 10) return showErr(f, 'Nimm mindestens 10 Zeichen.'); if (p !== f.again.value) return showErr(f, 'Die beiden Eingaben sind verschieden.');
    const b = $('.btn:not([type])', f); if (b.disabled) return; b.disabled = true; const bk = await backupKey(p); if (LOCKED) return; S.settings.bk = bk; save(); close();
    if (then === 'export') await A.export(); else toast('Das neue Passwort gilt ab jetzt');
  },
  openF: async f => { const b = $('.btn:not([type])', f); if (b.disabled) return; b.disabled = true; const r = PACK && await openBackup(PACK, f.pass.value); b.disabled = false; if (!r) return showErr(f, 'Das Passwort passt nicht zu dieser Datei.'); PACK = null; try { await loadBackup(JSON.parse(r.text), r.bk); } catch { badBackup(); } }
};
