/* node build.js  ->  ../docs (App) und ../vorschau (Ansicht mit Beispieldaten) */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const rd = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), out = (d, f, c) => { const p = path.join(__dirname, '..', d); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, f), c); };
const app = rd('app.js'), icons = Function('return ' + app.match(/const P = (\{[\s\S]*?\n\})/)[1])();
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`, tab = (k, t) => `<button data-tab="${k}">${ic(k)}${t}</button>`;
const O = Function(rd('zifferblatt.js') + ';return { DEFS, dialPlain }')();
const nav = tab('home', 'Monat') + tab('list', 'Buchungen') + `<button class="plus" data-a="add" aria-label="Eintragen">${ic('plus')}</button>` + tab('wealth', 'Vermögen') + tab('tax', 'Steuer');
const fill = (attr, head) => { const v = { ATTR: attr, HEAD: head, FONT: fs.readFileSync(path.join(__dirname, 'font.woff2')).toString('base64'), FONT2: fs.readFileSync(path.join(__dirname, 'font-jost.woff2')).toString('base64'), CSS: rd('app.css'), DEFS: O.DEFS, NAV: nav, COVER: O.dialPlain(), JS: ['core', 'steuer', 'sonder', 'vermoegen', 'einblick', 'zifferblatt', 'schutz', 'belege', 'lesen', 'lohn', 'vertrag', 'scan', 'app-steuer', 'app-sonder', 'app-vermoegen', 'app-einblick', 'app-lesen', 'app-schutz', 'app-konten'].map(f => rd(f + '.js')).join('') + app }; return rd('template.html').replace(/\{\{(\w+)\}\}/g, (_, k) => v[k]); };
/* connect-src 'none': Der Browser selbst verbietet der App jede Verbindung nach außen.
   'self', wasm-unsafe-eval und blob: braucht nur das Einlesen, für die Bibliotheken in lib/. Der Worker aus blob: erbt diese Regeln. */
const csp = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data:; connect-src 'none'; manifest-src 'self'; worker-src 'self' blob:; form-action 'none'; base-uri 'none'";
const html = fill('', `<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="description" content="Ausgaben, Vermögen und Steuer im Blick. Alle Daten bleiben auf deinem Gerät."><meta name="robots" content="noindex">
<meta name="theme-color" content="#2f3a23" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#2f3a23" media="(prefers-color-scheme: dark)">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Monatsblick">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-512.png">`);
out('docs', 'index.html', html);
out('docs', 'sw.js', rd('sw.js').replace('{{HASH}}', crypto.createHash('sha256').update(html).digest('hex').slice(0, 10)));
out('docs', 'manifest.webmanifest', JSON.stringify({ name: 'Monatsblick', short_name: 'Monatsblick', lang: 'de', start_url: './', scope: './', display: 'standalone', background_color: '#2f3a23', theme_color: '#2f3a23', icons: [{ src: 'icon-180.png', sizes: '180x180', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 1));
out('vorschau', 'index.html', fill(' data-preview', '<meta name="claude:search" content="Vorschau einer persönlichen Finanz-App für das Handy mit erfundenen Beispieldaten. Zeigt, was im Monat noch frei ist, dazu Buchungen, Verträge, Budgets, Sparziele, Auswertung, das gesamte Vermögen und die Vorbereitung der Steuererklärung mit geschätzter Erstattung. Ausgaben lassen sich in einer Zeile eintragen. Der Monat läuft als olivgrünes Zifferblatt: Messing zeigt das freie Geld, der Zeiger den heutigen Tag. Dazu Kalender, Geldfluss, Monatsabschluss, Budgets mit Übertrag, Sammlungen und Zukunftsrechner, ähnlich einem Haushaltsbuch oder Budgetplaner.">'));
for (const d of ['docs', 'vorschau']) { const to = path.join(__dirname, '..', d, 'lib'); fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, 'lib'), to, { recursive: true }); }
console.log('docs/index.html', Math.round(html.length / 1024), 'KB');
