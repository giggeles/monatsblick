/* Gezeichnete Teile: Zifferblatt, Skalen und Linien. Alle Winkel laufen von 12 Uhr im Uhrzeigersinn, 1 = eine Runde. */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="gGold" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#f7e3ae"/><stop offset=".45" stop-color="#d9ae5c"/><stop offset="1" stop-color="#a97c31"/></linearGradient>
<linearGradient id="gHand" x2="1" y2=".2"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="#e9ecdf"/><stop offset=".52" stop-color="#aeb5a0"/><stop offset="1" stop-color="#d6dbc9"/></linearGradient></defs></svg>`;
const polar = (r, t, c = 170) => { const a = (t - .25) * 2 * Math.PI; return `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`; };
const arc = (r, a, b, c = 170) => { const e = Math.min(b, a + .9999); return `M${polar(r, a, c)}A${r} ${r} 0 ${e - a > .5 ? 1 : 0} 1 ${polar(r, e, c)}`; };
/* Kurzer Zeiger: steht auf heute und kreuzt den Messingbogen. */
const hand = (t, a = 96, b = 153) => `<path class="hand" transform="rotate(${(t * 360).toFixed(2)} 170 170)" d="M170 ${170 - b}l3.600 9-1.100 ${b - a - 15}-2.500 6-2.500-6-1.100-${b - a - 15}z" style="filter:drop-shadow(0 1.500px 1.500px #0c100699)"/>`;
/* Messingbogen vom verbrauchten Anteil u bis zum Ende der Runde. Als Strichmuster, damit er sich weich bewegen kann. */
const restArc = u => `stroke-dasharray:${(1 - u).toFixed(4)}px 2px;stroke-dashoffset:${(-u).toFixed(4)}px`;
/* days: Tag im Monat je Strich. now: Index von heute oder -1. used: verbrauchter Anteil vom freien Geld. marks: noch offene Zahlungen [Index, Einnahme?]. */
function dialSvg({ days, now = -1, used = 0, marks = [], over = false }) {
  const n = days.length, at = i => (i + .5) / n, t = now >= 0 ? at(now) : null, u = Math.max(0, Math.min(1, used)), late = t !== null && u > (now + 1) / n + .02;
  return `<svg viewBox="0 0 340 340" aria-hidden="true">${days.map((d, i) => { const big = !i || d % 5 === 0, g = now >= 0 && i < now; return `<path class="${big ? 't5' : 't0'}${g ? ' gone' : ''}" d="M${polar(152, at(i))}L${polar(big ? 139 : 144, at(i))}"/>${(big && (!i || (i > 1 && i < n - 1))) ? `<text${g ? ' class="gone"' : ''} transform="translate(${polar(126, at(i))})" y="4.500">${d}</text>` : ''}`; }).join('')}
  ${marks.map(([i, inc]) => inc ? `<path d="M${polar(161, at(i) - .006)}L${polar(161, at(i) + .006)}L${polar(154.5, at(i))}z" fill="url(#gGold)" stroke="#0c1006" stroke-width=".5"/>` : `<circle r="2.300" transform="translate(${polar(157.8, at(i))})" fill="#f3f5ec"/>`).join('')}
  <path class="rail" d="${arc(108, 0, 1)}"/>${!over && u < .995 ? `<path class="rest" pathLength="1" data-u="${u.toFixed(4)}" style="${restArc(u)}" d="${arc(108, 0, 1)}"/>` : ''}${late ? `<path class="zu" d="${arc(108, t, u)}"/>` : ''}${t !== null ? hand(t) : ''}</svg>`;
}
const PLAINDAYS = Array.from({ length: 30 }, (_, i) => i + 1);
/* Blatt ohne Zahlen: Sperrbildschirm, Abdeckung, Begrüßung. */
const dialPlain = () => `<div class="dial" aria-hidden="true"><svg viewBox="0 0 340 340">${PLAINDAYS.map((d, i) => `<path class="${i % 5 ? 't0' : 't5'}" d="M${polar(150, i / 30)}L${polar(i % 5 ? 140 : 131, i / 30)}"/>`).join('')}<path class="rail" d="${arc(104, 0, 1)}"/><path class="rest" d="${arc(104, 1 / 3, 1)}"/>${hand(1 / 3, 62, 146)}<circle cx="170" cy="170" r="4" fill="url(#gGold)"/></svg></div>`;
/* Hilfsblatt für Sparziele */
const ring = p => `<svg class="ring" viewBox="0 0 80 80" aria-hidden="true"><path class="r0" d="${arc(32, 0, 1, 40)}"/>${p > 0 ? `<path class="r1" d="${arc(32, 0, Math.min(1, p), 40)}"/>` : ''}${Array.from({ length: 12 }, (_, i) => `<path class="rt" d="M${polar(26, i / 12, 40)}L${polar(i % 3 ? 24 : 22, i / 12, 40)}"/>`).join('')}<text x="40" y="46.500">${Math.min(999, Math.floor(p * 100 + .001))}</text></svg>`;
/* Tagesskala: der Monat als Lineal, Balken nach oben sind Ausgaben. */
function dayScale(l, nowIdx) {
  const n = l.length, w = 340 / n, max = Math.max(...l.map(d => d.v), 1), H = 46;
  return `<svg class="skala" viewBox="0 0 340 66" aria-hidden="true">${l.map((d, i) => { const x = i * w, h = d.v > 0 ? Math.max(2, d.v / max * H) : 0, big = !i || d.day % 5 === 0; return `${h ? `<rect x="${(x + 1.2).toFixed(2)}" y="${(H - h).toFixed(1)}" width="${(w - 2.4).toFixed(2)}" height="${h.toFixed(1)}" rx="1.500" fill="${i === nowIdx ? 'var(--gold)' : nowIdx >= 0 && i > nowIdx ? '#ffffff26' : '#c3cbb0'}"/>` : ''}<path d="M${(x + w / 2).toFixed(2)} ${H + 3}v${big ? 6 : 3}" stroke="var(--auf2)" stroke-width="${big ? 1.3 : .9}" opacity="${big ? .9 : .5}"/>${big && (!i || i > 2) ? `<text x="${(x + w / 2).toFixed(2)}" y="65" text-anchor="middle">${d.day}</text>` : ''}`; }).join('')}</svg>`;
}
/* Lineal von 0 bis 100 Prozent mit gefülltem Anteil */
const partScale = (p, text) => `<svg class="skala" viewBox="0 0 340 40" aria-hidden="true"><rect y="4" width="340" height="6" rx="1.500" fill="#ffffff1f"/><rect y="4" width="${(340 * Math.max(0, Math.min(1, p))).toFixed(1)}" height="6" rx="1.500" fill="var(--gold)"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${(.6 + i * 16.94).toFixed(1)} 14v${i % 5 ? 3 : 6}" stroke="var(--auf2)" stroke-width="${i % 5 ? .9 : 1.3}" opacity="${i % 5 ? .5 : .9}"/>`).join('')}${[0, 25, 50, 75, 100].map((v, i) => `<text x="${i * 85}" y="34" text-anchor="${i ? i === 4 ? 'end' : 'middle' : 'start'}">${v}${i === 4 ? text : ''}</text>`).join('')}</svg>`;
const ln = (d, c = 'ln') => `<path class="${c}" d="${d}"/>`, dot = (x, y, r = 5) => `<circle class="dot" cx="${x}" cy="${y}" r="${r}"/>`;
