/* Verträge kündigen: Schreiben und Termine für den Kalender. Ohne Oberfläche. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'));
const deDate = d => toDate(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
/* o: name, addr, no (Kundennummer), end (letzter Tag des Vertrags, leer: nächstmöglich) */
function cancelText(r, o, today) {
  const to = o.end ? `fristgerecht zum ${deDate(o.end)}, ersatzweise zum nächstmöglichen Zeitpunkt` : 'zum nächstmöglichen Zeitpunkt';
  return [[o.name, o.addr].filter(Boolean).join('\n'), deDate(today), `Kündigung: ${r.name}${o.no ? `\nKunden- oder Vertragsnummer: ${o.no}` : ''}`, 'Sehr geehrte Damen und Herren,', `hiermit kündige ich den oben genannten Vertrag ${to}.`, 'Bitte bestätigen Sie mir die Kündigung und den Tag, an dem der Vertrag endet.', `Mit freundlichen Grüßen${o.name ? `\n${o.name}` : ''}`].filter(Boolean).join('\n\n');
}
/* Verträge mit einer Frist, die noch läuft, die nächste zuerst. */
const deadlines = (state, today) => state.rec.filter(r => r.amount < 0).map(r => ({ r, ...cancelBy(r, today) })).filter(x => x.by && x.by >= today).sort((a, b) => a.by < b.by ? -1 : 1);
/* Ganztägige Termine: Verträge am letzten Kündigungstag, Erinnerung zwei Wochen und zwei Tage vorher um 9 Uhr.
   Oder frei als { id, d, s: Titel, t: Text, alarm: [Auslöser], every: Wiederholung }. Beträge stehen nicht drin. */
function icsOf(list, now = new Date()) {
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n'), day = d => d.replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, ''), size = c => new TextEncoder().encode(c).length;
  /* Zeilen dürfen höchstens 75 Byte lang sein. */
  const fold = s => { let out = '', n = 0; for (const c of s) { if (n + size(c) > 73) { out += '\r\n '; n = 1; } out += c; n += size(c); } return out; };
  const alarm = (t, s) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e(s)}`, `TRIGGER:${t}`, 'END:VALARM'];
  const one = o => ['BEGIN:VEVENT', `UID:${o.id}-${day(o.d)}@monatsblick`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(o.d)}`, `DTEND;VALUE=DATE:${day(addDays(o.d, 1))}`, ...(o.every ? [`RRULE:${o.every}`] : []), `SUMMARY:${e(o.s)}`, `DESCRIPTION:${e(o.t)}`, 'TRANSP:TRANSPARENT', ...o.alarm.flatMap(t => alarm(t, o.s)), 'END:VEVENT'];
  const l = list.flatMap(x => one(x.r ? { id: x.r.id, d: x.by, s: `${x.r.name} kündigen`, t: `Letzter Tag für die Kündigung zum ${deDate(x.end)}.`, alarm: ['-P13DT15H', '-P1DT15H'] } : x));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Monatsblick//DE', 'CALSCALE:GREGORIAN', ...l, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
if (typeof module !== 'undefined') { module.exports = { cancelText, deadlines, icsOf }; Object.assign(globalThis, module.exports); }
