/* Gezeichnete Gegenstände. Alles ist genäht, geprägt oder gefüllt, und durch alles läuft derselbe rote Faden. */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="oLeder" x2=".3" y2="1"><stop stop-color="#b98556"/><stop offset=".55" stop-color="#94623a"/><stop offset="1" stop-color="#6d4426"/></linearGradient>
<linearGradient id="oMessing" x2=".4" y2="1"><stop stop-color="#f6e0a4"/><stop offset=".45" stop-color="#cfa04a"/><stop offset="1" stop-color="#8f6724"/></linearGradient>
<radialGradient id="oMuenze" cx=".35" cy=".28" r=".85"><stop stop-color="#fbe9b4"/><stop offset=".5" stop-color="#d9ac55"/><stop offset="1" stop-color="#9c7029"/></radialGradient>
<linearGradient id="oPapier" x2=".2" y2="1"><stop stop-color="#fdfdf8"/><stop offset="1" stop-color="#dfe2d1"/></linearGradient>
<linearGradient id="oKraft" x2=".25" y2="1"><stop stop-color="#d3b88b"/><stop offset="1" stop-color="#a98a5a"/></linearGradient>
<linearGradient id="oKlappe" x2=".1" y2="1"><stop stop-color="#dcc49a"/><stop offset="1" stop-color="#bb9d6c"/></linearGradient>
<radialGradient id="oHorn" cx=".36" cy=".26" r=".95"><stop stop-color="#fffdf2"/><stop offset=".55" stop-color="#e9e3cb"/><stop offset="1" stop-color="#b5ac8a"/></radialGradient>
<linearGradient id="oGlas" x2="1" y2="0"><stop stop-color="#fff" stop-opacity=".42"/><stop offset=".22" stop-color="#fff" stop-opacity=".1"/><stop offset=".8" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient>
<filter id="oSchatten" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="4.5" flood-color="#0c1106" flood-opacity=".5"/></filter></defs></svg>`;
/* Garn: Schatten, Faden, Drehung */
const yarn = (d, w = 3) => `<g class="yarn"><path class="y0" d="${d}" stroke-width="${w}"/><path class="y1" d="${d}" stroke-width="${w}"/><path class="y2" d="${d}" stroke-width="${w * .42}"/></g>`;
const obj = (html, box = '0 0 120 120', cls = '') => `<svg class="obj ${cls}" viewBox="${box}" aria-hidden="true">${html}</svg>`;
const coin = (x, y, r) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="url(#oMuenze)" stroke="#8a6221" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="${r * .72}" fill="none" stroke="#8a6221" stroke-opacity=".55" stroke-width=".9"/></g>`;
const eye = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#oMessing)" stroke="#7a581e" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="${r * .5}" fill="#1a2010"/>`;

/* Geldbeutel: je mehr Geld frei ist, desto mehr Münzen schauen heraus. */
function oPurse(ratio) {
  const spots = [[60, 25, 14], [38, 32, 12.5], [82, 32, 12.5], [49, 16, 11.5], [72, 15, 11.5]], n = ratio > 0 ? Math.max(1, Math.min(5, Math.ceil(ratio * 6))) : 0;
  return obj(`<g filter="url(#oSchatten)">${spots.slice(0, n).reverse().map(c => coin(...c)).join('')}
  <path d="M25 44C9 60 5 100 33 109c17 5 37 5 54 0 28-9 24-49 8-65Q60 30 25 44Z" fill="url(#oLeder)"/>
  <path d="M41 45c-6 9-9 17-9 26M52 42c-2 8-3 13-3 21M68 42c2 8 3 13 3 21M79 45c6 9 9 17 9 26" fill="none" stroke="#5a3719" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M17 84c1 9 7 16 18 19 17 4 33 4 50 0 11-3 17-10 18-19" fill="none" stroke="#e8c99c" stroke-opacity=".75" stroke-width="1.5" stroke-dasharray="4.5 3.5" stroke-linecap="round"/>
  <path d="M22 47Q60 27 98 47" fill="none" stroke="#6d4c17" stroke-width="8" stroke-linecap="round"/><path d="M22 46Q60 26 98 46" fill="none" stroke="url(#oMessing)" stroke-width="6.5" stroke-linecap="round"/>
  <circle cx="54.5" cy="31" r="5.2" fill="url(#oMuenze)" stroke="#7a581e" stroke-width=".7"/><circle cx="65.5" cy="31" r="5.2" fill="url(#oMuenze)" stroke="#7a581e" stroke-width=".7"/></g>`);
}
const oReceipt = () => obj(`<g filter="url(#oSchatten)" transform="rotate(7 60 60)"><path d="M30 10c10-5 50-5 60 0v92l-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5V10Z" fill="url(#oPapier)"/>
  <g stroke="#7d8468" stroke-width="2.6" stroke-linecap="round"><path d="M40 34h22M40 46h16M40 58h25M40 70h14"/><path d="M74 34h7M76 46h5M72 58h9M76 70h5" stroke="#364328"/></g>
  <path d="M39 81h42" stroke="#7d8468" stroke-width="1.4" stroke-dasharray="3 3"/><path d="M40 92h12" stroke="#364328" stroke-width="3.6" stroke-linecap="round"/><path d="M68 92h13" stroke="#364328" stroke-width="3.6" stroke-linecap="round"/>${eye(60, 18, 5.5)}</g>`);
/* Umschlag mit Fadenverschluss: Der Faden liegt als Acht um zwei Knöpfe. */
const oEnvelope = () => obj(`<g filter="url(#oSchatten)" transform="rotate(-5 60 62)"><rect x="10" y="26" width="100" height="74" rx="5" fill="url(#oKraft)"/><path d="M12 98l36-32M108 98L72 66" stroke="#7d6237" stroke-opacity=".45" stroke-width="1.4"/>
  <path d="M10 31a5 5 0 0 1 5-5h90a5 5 0 0 1 5 5L66 63q-6 4-12 0Z" fill="url(#oKlappe)" stroke="#8a6d3f" stroke-opacity=".6"/>
  <circle cx="60" cy="51" r="8.5" fill="url(#oLeder)" stroke="#5a3719" stroke-width=".7"/><circle cx="60" cy="79" r="8.5" fill="url(#oLeder)" stroke="#5a3719" stroke-width=".7"/>
  ${yarn('M54 46C44 56 76 72 66 84C60 90 50 84 54 76C60 66 74 58 67 47C62 41 54 44 53 51C54 62 72 70 69 80C66 92 88 88 92 104', 2.4)}<circle cx="60" cy="51" r="2" fill="#f6e0a4"/><circle cx="60" cy="79" r="2" fill="#f6e0a4"/></g>`);
/* Maßband */
const oTape = () => obj(`<g filter="url(#oSchatten)"><path d="M54 87h58v17H54Z" fill="url(#oPapier)"/><path d="M62 87v7M69 87v5M76 87v7M83 87v5M90 87v7M97 87v5M104 87v7" stroke="#364328" stroke-width="1.5"/><rect x="107" y="85.5" width="6" height="20" rx="1.5" fill="url(#oMessing)"/>
  <circle cx="54" cy="60" r="44" fill="url(#oPapier)"/>${[38, 32.5, 27, 21.5].map(r => `<circle cx="54" cy="60" r="${r}" fill="none" stroke="#8b9272" stroke-opacity=".8" stroke-width="1.3"/>`).join('')}
  ${Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 2 * Math.PI, l = i % 3 ? 40.5 : 38.5; return `<path d="M${(54 + 43 * Math.cos(a)).toFixed(1)} ${(60 + 43 * Math.sin(a)).toFixed(1)}L${(54 + l * Math.cos(a)).toFixed(1)} ${(60 + l * Math.sin(a)).toFixed(1)}" stroke="#364328" stroke-width="1.2"/>`; }).join('')}
  <circle cx="54" cy="60" r="15" fill="url(#oLeder)"/>${eye(54, 60, 6.5)}</g>`);
/* Einmachglas: Füllhöhe = Anteil des Sparziels */
function oJar(p) {
  const n = p <= 0 ? 0 : Math.max(1, Math.round(Math.min(1, p) * 36)), c = [];
  for (let i = 0; i < n; i++) { const row = Math.floor(i / 4), k = i % 4; c.push(`<ellipse cx="${20 + k * 13 + (row % 2 ? 2 : -1)}" cy="${(89 - row * 6.6 - (k % 2) * 1.4).toFixed(1)}" rx="9" ry="4.8" fill="url(#oMuenze)" stroke="#8a6221" stroke-width=".8"/>`); }
  return obj(`<g filter="url(#oSchatten)"><path d="M15 21h50c0 5 7 6 7 15v50c0 7-4 11-11 11H19C12 97 8 93 8 86V36c0-9 7-10 7-15Z" fill="#e9f0dc" fill-opacity=".17"/></g>${c.join('')}
  <path d="M15 21h50c0 5 7 6 7 15v50c0 7-4 11-11 11H19C12 97 8 93 8 86V36c0-9 7-10 7-15Z" fill="url(#oGlas)" stroke="#f4f8ea" stroke-opacity=".6" stroke-width="1.4"/><path d="M15 40v40" stroke="#fff" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/>
  <rect x="11" y="6" width="58" height="13" rx="3.5" fill="url(#oMessing)" stroke="#7a581e" stroke-width=".6"/><path d="M12 12.500h56" stroke="#7a581e" stroke-opacity=".5"/>
  ${yarn('M14 24Q40 29 66 24', 2.6)}${yarn('M40 27C28 16 22 33 40 27C58 16 60 34 40 27', 2.4)}${yarn('M40 27C36 34 33 38 30 45', 2.2)}${yarn('M40 27C45 34 46 40 50 43', 2.2)}`, '0 0 80 102', 'jar');
}
/* Akte mit Fadenheftung: drei Löcher am Rücken, der Faden hält alles zusammen. */
const oFile = () => obj(`<g filter="url(#oSchatten)" transform="rotate(4 60 60)"><path d="M26 12h72a4 4 0 0 1 4 4v88a4 4 0 0 1-4 4H26Z" fill="url(#oKlappe)"/><path d="M30 9h64v94H30Z" fill="url(#oPapier)" transform="rotate(3 60 60)"/><path d="M30 11h65v94H30Z" fill="url(#oPapier)"/>
  <path d="M22 16a4 4 0 0 1 4-4h64a4 4 0 0 1 4 4v88a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4Z" fill="url(#oKraft)" stroke="#8a6d3f" stroke-opacity=".5" stroke-width=".8"/><path d="M38 12v96" stroke="#7d6237" stroke-opacity=".5" stroke-width="1.3"/>
  <rect x="46" y="24" width="40" height="27" rx="2" fill="url(#oPapier)" stroke="#8a6d3f" stroke-opacity=".5" stroke-width=".7"/><path d="M52 33h28M52 41h18" stroke="#364328" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="66" cy="78" r="15" fill="url(#oLeder)" stroke="#5a3719" stroke-width=".7"/><circle cx="66" cy="78" r="12" fill="none" stroke="#e8c99c" stroke-opacity=".75" stroke-width="1.1" stroke-dasharray="3 2.4"/><text x="66" y="85" text-anchor="middle" font-family="Barlow" font-weight="600" font-size="20" fill="#f6e0a4">§</text>
  ${[32, 60, 88].map(y => `<circle cx="30" cy="${y}" r="2.6" fill="#1a2010"/>`).join('')}${yarn('M30 60V32L21 30', 2.4)}${yarn('M30 60V88L21 90', 2.4)}${yarn('M30 60C40 56 44 66 34 66C28 66 28 60 30 60C24 72 30 84 27 100', 2.4)}</g>`);
/* Nähkästchen: je Vermögensart eine Garnrolle, so hoch wie ihr Anteil. l = [[Farbe, Anteil], …] */
const oBox = l => { const m = Math.max(...l.map(x => x[1]), .01), n = l.length, w = 88 / Math.max(n, 3); return obj(`<g filter="url(#oSchatten)"><path d="M20 20h80l8 38H12Z" fill="#7a5530"/><path d="M25 24h70l6 32H19Z" fill="#b98b57"/><path d="M12 56h96v14H12Z" fill="#4a2f17"/>
  ${l.map(([c, p], i) => { const x = 16 + (88 - w * n) / 2 + w * i + 2, h = 14 + 32 * p / m, y = 70 - h; return `<rect x="${x}" y="${y - 4}" width="${w - 4}" height="4.500" rx="1.5" fill="#e0c293"/><rect x="${x + 2}" y="${y}" width="${w - 8}" height="${h}" fill="${c}"/>${Array.from({ length: Math.ceil(h / 3) }, (_, k) => `<path d="M${x + 2} ${y + 1.5 + k * 3}l${w - 8} -1" stroke="#00000038" stroke-width=".9"/>`).join('')}<rect x="${x + 2}" y="${y}" width="${(w - 8) * .3}" height="${h}" fill="#ffffff2e"/>`; }).join('')}
  <path d="M9 64h102l-3 42a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4Z" fill="url(#oLeder)"/><path d="M9 64h102v5H9Z" fill="#d9b98c"/><path d="M12 82c30 3 66-3 96 0M13 95c32-3 60 3 94 0" stroke="#5a3719" stroke-opacity=".35" fill="none"/><rect x="51" y="62" width="18" height="17" rx="3" fill="url(#oMessing)" stroke="#7a581e" stroke-width=".7"/><circle cx="60" cy="71" r="2.8" fill="#1a2010"/>
  ${yarn('M60 72C56 84 72 88 66 100', 2.4)}</g>`); };
/* Die ganze Tasche, zugeschnallt und mit Messingschloss. Steht für Sperre und Abdeckung. */
const oBag = () => obj(`<g filter="url(#oSchatten)"><path d="M40 30C40 6 80 6 80 30" fill="none" stroke="#5a3719" stroke-width="8" stroke-linecap="round"/><path d="M40 30C40 7 80 7 80 30" fill="none" stroke="#a87248" stroke-width="5" stroke-linecap="round"/>
  <path d="M14 34a7 7 0 0 1 7-7h78a7 7 0 0 1 7 7l3 64a9 9 0 0 1-9 9H20a9 9 0 0 1-9-9Z" fill="#6f8052"/><path d="M15 90l-1 8a6 6 0 0 0 6 6h80a6 6 0 0 0 6-6l-1-8" fill="none" stroke="#dfe6c8" stroke-opacity=".5" stroke-width="1.3" stroke-dasharray="4 3"/>
  <path d="M14 34a7 7 0 0 1 7-7h78a7 7 0 0 1 7 7l1 27c0 6-4 9-9 10l-30 5q-8 1-16 0l-30-5c-5-1-9-4-9-10Z" fill="#8b9c69"/><path d="M18 36l-1 24c0 4 2 6 6 7l30 5q7 1 14 0l30-5c4-1 6-3 6-7l-1-24" fill="none" stroke="#f0f4e0" stroke-opacity=".65" stroke-width="1.3" stroke-dasharray="4 3"/>
  <path d="M51 27h18v54H51Z" fill="url(#oLeder)"/><path d="M54 29v50M66 29v50" stroke="#e8c99c" stroke-opacity=".7" stroke-width="1.1" stroke-dasharray="3.500 2.500"/><rect x="47" y="60" width="26" height="6" rx="2" fill="url(#oMessing)" stroke="#7a581e" stroke-width=".6"/>
  <path d="M53 84v-8a7 7 0 0 1 14 0v8" fill="none" stroke="#7a581e" stroke-width="4.600"/><path d="M53 84v-8a7 7 0 0 1 14 0v8" fill="none" stroke="#e8c674" stroke-width="3"/><rect x="47" y="82" width="26" height="21" rx="4" fill="url(#oMessing)" stroke="#7a581e" stroke-width=".7"/><circle cx="60" cy="90.500" r="2.800" fill="#1a2010"/><path d="M60 91v6" stroke="#1a2010" stroke-width="2.200" stroke-linecap="round"/>
  ${yarn('M67 78C76 74 80 82 72 84C66 85 66 77 74 79C84 82 80 94 88 100', 2.4)}</g>`);
/* Knopf: vier Löcher, mit rotem Garn als Plus angenäht */
const oButton = () => `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="url(#oHorn)"/><circle cx="32" cy="32" r="24" fill="none" stroke="#9b9270" stroke-opacity=".55" stroke-width="2"/><circle cx="32" cy="33" r="24" fill="none" stroke="#fff" stroke-opacity=".7"/>${[[32, 18], [32, 46], [18, 32], [46, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#4b4630"/>`).join('')}${yarn('M18 32H46', 5)}${yarn('M32 18V46', 5)}</svg>`;
const oNeedle = (x, y) => `<g transform="translate(${x} ${y}) rotate(38)"><path d="M-2.6 0C-2.6-4 2.6-4 2.6 0L1.2 44 0 52-1.2 44Z" fill="url(#oMessing)" stroke="#6d4c17" stroke-width=".5"/><ellipse cx="0" cy="3" rx=".9" ry="3" fill="#1a2010"/></g>`;
