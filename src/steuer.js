/* Steuer: erkennen, rechnen, zuordnen. Ohne Oberfläche. Beträge in Cent, nur der Tarif rechnet in vollen Euro.
   Gilt für Arbeitnehmer in Einzelveranlagung ohne Kinder. Das Ergebnis ist eine Schätzung. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'));

/* Werte je Steuerjahr. Quellen stehen im README. Für ein neues Jahr hier eine Zeile ergänzen. */
const TAXYEARS = {
  2022: { gf: 10347, a: [1088.67, 1400], z2: 14926, b: [206.43, 2397, 869.32], z3: 58596, c: 9336.45, z4: 277825, d: 17671.20, km: [30, 38], unionExtra: false, partei: 165000, uebung: 300000, ehren: 84000, rvMax: 2563900, rvPart: .94, soli: 1695600, bbg: [705000, 483750], sv: { rv: .093, av: .012, kv: .0795, pv: .01875 }, wk: 120000, ho: 500, hoDays: 120, saver: 80100, pflicht: '2023-10-02', frei: '2026-12-31' },
  2023: { gf: 10908, a: [979.18, 1400], z2: 15999, b: [192.59, 2397, 966.53], z3: 62809, c: 9972.98, z4: 277825, d: 18307.73, km: [30, 38], unionExtra: false, partei: 165000, uebung: 300000, ehren: 84000, rvMax: 2652800, soli: 1754300, bbg: [730000, 498750], sv: { rv: .093, av: .013, kv: .081, pv: .021 }, pflicht: '2024-09-02', frei: '2027-12-31' },
  2024: { gf: 11784, a: [954.80, 1400], z2: 17005, b: [181.19, 2397, 991.21], z3: 66760, c: 10636.31, z4: 277825, d: 18971.06, km: [30, 38], unionExtra: false, partei: 165000, uebung: 300000, ehren: 84000, rvMax: 2756600, soli: 1813000, bbg: [755000, 517500], sv: { rv: .093, av: .013, kv: .0815, pv: .023 }, pflicht: '2025-07-31', frei: '2028-12-31' },
  2025: { gf: 12096, a: [932.30, 1400], z2: 17443, b: [176.64, 2397, 1015.13], z3: 68480, c: 10911.92, z4: 277825, d: 19246.67, km: [30, 38], unionExtra: false, partei: 165000, uebung: 300000, ehren: 84000, rvMax: 2934400, soli: 1995000, bbg: [805000, 551250], sv: { rv: .093, av: .013, kv: .0855, pv: .024 }, pflicht: '2026-07-31', frei: '2029-12-31' },
  2026: { gf: 12348, a: [914.51, 1400], z2: 17799, b: [173.10, 2397, 1034.87], z3: 69878, c: 11135.63, z4: 277825, d: 19470.38, km: [38, 38], unionExtra: true, partei: 330000, uebung: 330000, ehren: 96000, rvMax: 3082600, soli: 2035000, bbg: [845000, 581250], sv: { rv: .093, av: .013, kv: .0875, pv: .024 }, pflicht: '2027-08-02', frei: '2030-12-31' }
};
const lastTaxYear = Math.max(...Object.keys(TAXYEARS)), firstTaxYear = Math.min(...Object.keys(TAXYEARS));
/* Spätere Jahre rechnen mit den letzten bekannten Werten und sind als vorläufig markiert. */
const taxParams = y => ({ wk: FLAT.wk, ho: FLAT.ho, hoDays: FLAT.hoDays, saver: FLAT.saver, rvPart: 1, ...TAXYEARS[TAXYEARS[y] ? y : lastTaxYear], y, ...(TAXYEARS[y] ? { prov: false } : { prov: true, pflicht: null, frei: `${+y + 4}-12-31` }) });
/* Pauschalen, die in allen Jahren gleich sind oder seit 2023 gelten. Abweichungen stehen oben im Jahr. */
const FLAT = { wk: 123000, konto: 1600, ho: 600, hoDays: 210, trip: 30, meal: 1400, mealFull: 2800, notCar: 450000, phone: [.2, 2000], flat2: 100000, sa: 3600, saver: 100000, gwg: 95200, other: 190000, dienst: [.2, 400000], handwerk: [.2, 120000] };

/* k: Anlage, Gruppe, Name, kurze Erklärung. line: Zeilen im Formular 2025. */
const TAX = {
  arbeitsmittel: { form: 'N', grp: 'wk', name: 'Arbeitsmittel', line: '54 bis 56', hint: 'Laptop, Fachbücher, Schreibtisch, Arbeitskleidung. Zählt mit dem beruflichen Anteil.' },
  fortbildung: { form: 'N', grp: 'wk', name: 'Fortbildung und Studium', line: '60', hint: 'Kurse, Prüfungen, Semesterbeitrag. Beim dualen Studium oder in der Ausbildung mit Vertrag voll absetzbar.' },
  oepnv: { form: 'N', grp: 'weg', name: 'Tickets für den Arbeitsweg', line: '27 bis 50', hint: 'Zählen statt der Entfernungspauschale, wenn sie im Jahr höher sind.' },
  reise: { form: 'N', grp: 'wk', name: 'Reisekosten', line: '65 bis 71', hint: 'Fahrkarten und Hotel für Dienstreisen, Hochschule oder Berufsschule, soweit nicht erstattet.' },
  telefon: { form: 'N', grp: 'wk', name: 'Telefon und Internet', line: '61 bis 64', hint: 'Ohne Nachweis 20 Prozent, höchstens 20 € im Monat.' },
  verband: { form: 'N', grp: 'union', name: 'Gewerkschaft und Berufsverband', line: '53', hint: 'Ab 2026 zusätzlich zum Pauschbetrag.' },
  bewerbung: { form: 'N', grp: 'wk', name: 'Bewerbungen', line: '61 bis 64', hint: 'Fotos, Mappen, Fahrten zum Gespräch.' },
  umzug: { form: 'N', grp: 'wk', name: 'Umzug wegen der Arbeit', line: '61 bis 64', hint: 'Nur bei beruflichem Anlass.' },
  zweit: { form: 'N, doppelte Haushaltsführung', grp: 'wk', name: 'Zweitwohnung am Arbeitsort', hint: 'Höchstens 1.000 € im Monat. Setzt einen eigenen Haushalt am Hauptwohnort voraus.' },
  konto: { form: 'N', grp: 'wk', name: 'Kontoführung', line: '61 bis 64', hint: '16 € zählt die App schon pauschal. Trag hier nur mehr ein, wenn du es nachweisen kannst.' },
  steuerhilfe: { form: 'N', grp: 'wk', name: 'Steuersoftware und Beratung', line: '61 bis 64', hint: 'Nur der Teil für deinen Arbeitslohn.' },
  wkrest: { form: 'N', grp: 'wk', name: 'Andere Werbungskosten', line: '61 bis 64', hint: 'Alles andere, was du für den Beruf bezahlt hast.' },
  spende: { form: 'Sonderausgaben', grp: 'sa', name: 'Spenden', hint: 'Bis 300 € genügt der Kontoauszug, darüber brauchst du eine Zuwendungsbestätigung.' },
  partei: { form: 'Sonderausgaben', grp: 'partei', name: 'Partei: Beiträge und Spenden', hint: 'Die Hälfte senkt direkt deine Steuer.' },
  basisrente: { form: 'Vorsorgeaufwand', grp: 'rv', name: 'Basisrente (Rürup)', hint: 'Voll absetzbar bis zum Höchstbetrag.' },
  vorsorge: { form: 'Vorsorgeaufwand', grp: 'other', name: 'Haftpflicht, Unfall, Berufsunfähigkeit', hint: 'Wirkt nur, solange du mit Kranken- und Pflegeversicherung unter 1.900 € bleibst.' },
  riester: { form: 'AV', grp: 'info', name: 'Riester', hint: 'Das Finanzamt prüft selbst, ob dir mehr als die Zulage zusteht.' },
  krankheit: { form: 'Außergewöhnliche Belastungen', grp: 'agb', name: 'Krankheitskosten', hint: 'Zählen erst über deiner zumutbaren Belastung. Für Medikamente brauchst du ein Rezept.' },
  haushalt: { form: 'Haushaltsnahe Aufwendungen', grp: 'dienst', name: 'Hilfe im Haushalt', hint: 'Putzhilfe, Hausmeister, auch aus der Nebenkostenabrechnung. Nur per Überweisung bezahlt.' },
  handwerk: { form: 'Haushaltsnahe Aufwendungen', grp: 'handwerk', name: 'Handwerker', hint: '20 Prozent der Arbeitskosten, ohne Material. Nur per Überweisung bezahlt.' },
  kapital: { form: 'KAP', grp: 'kap', name: 'Zinsen und Dividenden', inc: true, hint: 'Bis 1.000 € im Jahr steuerfrei, bis 2022 waren es 801 €.' },
  uebung: { form: 'N', grp: 'info', name: 'Übungsleiter und Ehrenamt', inc: true, hint: 'Bis zum Freibetrag steuerfrei, gehört trotzdem in die Erklärung.' }
};
/* Eindeutige Wörter ordnet die App selbst zu, bei den anderen fragt sie einmal und merkt sich die Antwort. */
const TAXSURE = {
  verband: ['gewerkschaft', 'ig metall', 'verdi', 'ver.di', 'evg', 'gdl', 'ig bce', 'berufsverband'], vorsorge: ['haftpflicht', 'berufsunfähigkeit', 'unfallversicherung', 'risikoleben', 'zahnzusatz', 'krankenzusatz'],
  spende: ['spende', 'spenden', 'unicef', 'rotes kreuz', 'drk', 'wikimedia', 'ärzte ohne grenzen', 'wwf', 'greenpeace', 'brot für die welt', 'betterplace'], oepnv: ['deutschlandticket', 'jobticket', 'monatskarte', 'jahreskarte'],
  partei: ['parteibeitrag', 'parteispende'], basisrente: ['basisrente', 'rürup'], riester: ['riester'], kapital: ['zinsen', 'dividende', 'ausschüttung'], uebung: ['übungsleiter', 'ehrenamtspauschale']
};
const TAXASK = {
  arbeitsmittel: ['laptop', 'notebook', 'macbook', 'ipad', 'tablet', 'monitor', 'bildschirm', 'tastatur', 'maus', 'headset', 'schreibtisch', 'bürostuhl', 'drucker', 'toner', 'software', 'microsoft 365', 'fachbuch', 'arbeitskleidung', 'arbeitsschuhe', 'sicherheitsschuhe', 'werkzeug', 'taschenrechner', 'schreibwaren', 'bürobedarf'],
  fortbildung: ['semesterbeitrag', 'studiengebühr', 'studiengebühren', 'fortbildung', 'weiterbildung', 'seminar', 'lehrgang', 'prüfungsgebühr', 'sprachkurs', 'udemy', 'coursera', 'fachliteratur'],
  telefon: ['internet', 'handyvertrag', 'telekom', 'vodafone', 'o2', '1&1', 'dsl', 'congstar'], reise: ['dienstreise', 'bahncard', 'geschäftsreise'],
  krankheit: ['apotheke', 'zahnarzt', 'arzt', 'brille', 'optiker', 'kontaktlinsen', 'physio', 'krankenhaus', 'zahnreinigung', 'zuzahlung'],
  handwerk: ['handwerker', 'schornsteinfeger', 'maler', 'elektriker', 'klempner', 'sanitär', 'heizungswartung'], haushalt: ['nebenkostenabrechnung', 'putzhilfe', 'reinigungskraft', 'hausmeister', 'gärtner', 'winterdienst', 'fensterputzer', 'haushaltshilfe'],
  umzug: ['umzug', 'umzugswagen'], bewerbung: ['bewerbung', 'bewerbungsfoto', 'bewerbungsfotos'], steuerhilfe: ['steuerberater', 'lohnsteuerhilfe', 'wiso steuer', 'taxfix', 'smartsteuer', 'steuersoftware'], konto: ['kontoführung'], zweit: ['zweitwohnung', 'wohnheim']
};
const TAXQ = { arbeitsmittel: 'Brauchst du das für die Arbeit?', fortbildung: 'Ist das für Beruf, Ausbildung oder duales Studium?', telefon: 'Nutzt du das auch für die Arbeit?', reise: 'War das für die Arbeit und nicht erstattet?', krankheit: 'Hast du das selbst bezahlt, mit Rezept oder Rechnung?', handwerk: 'Mit Rechnung und per Überweisung bezahlt?', haushalt: 'Mit Rechnung und per Überweisung bezahlt?', umzug: 'Bist du wegen der Arbeit umgezogen?', bewerbung: 'War das für eine Bewerbung?', steuerhilfe: 'War das für deine Steuererklärung?', konto: 'Ist das dein Gehaltskonto?', zweit: 'Ist das eine Zweitwohnung wegen der Arbeit?' };
const hitWord = (n, lists) => { let best = null, len = 0; for (const [k, l] of Object.entries(lists)) for (const w of l) if (w.length > len && ((' ' + n + ' ').includes(' ' + w + ' ') || (w.length >= 6 && n.includes(w)))) { best = k; len = w.length; } return best; };
function guessTax(note, amount) {
  const n = norm(note); if (!n) return null;
  const sure = hitWord(n, TAXSURE), k = sure || hitWord(n, TAXASK);
  return k && !!TAX[k].inc === amount > 0 ? { k, sure: !!sure } : null;
}
/* Zuordnung einer Buchung: eigene Wahl, dann gelernte Antwort, dann eindeutiges Wort. tax.k = '' heißt „nein“. */
function taxOf(state, t) {
  if (t.tax) return t.tax.k ? t.tax : null;
  const n = norm(t.note), r = Object.hasOwn(state.tax.rules, n) ? state.tax.rules[n] : undefined;
  if (r !== undefined) return r && !!TAX[r].inc === t.amount > 0 ? { k: r, auto: true } : null;
  const g = guessTax(t.note, t.amount);
  return g?.sure ? { k: g.k, auto: true } : null;
}
/* Rückgaben gehören zu ihrem Kauf: Was zurückkam, hat nichts gekostet. */
function taxNet(state) {
  const back = {}, ids = new Set(state.tx.map(t => t.id)); for (const t of state.tx) if (t.of && t.amount > 0 && ids.has(t.of)) back[t.of] = (back[t.of] || 0) + t.amount;
  return t => t.of && ids.has(t.of) ? 0 : t.amount < 0 && back[t.id] ? Math.min(0, t.amount + back[t.id]) : t.amount;
}
function taxAsk(state, year) {
  const out = {}, net = taxNet(state);
  for (const t of state.tx) {
    if (t.date.slice(0, 4) !== String(year) || t.tax || t.bonus || (t.amount < 0 && isBack(state, t)) || Object.hasOwn(state.tax.rules, norm(t.note))) continue;
    const cost = net(t); if (!cost) continue; const g = guessTax(t.note, cost); if (!g || g.sure) continue;
    const o = out[norm(t.note)] ||= { key: norm(t.note), note: t.note, k: g.k, n: 0, sum: 0 }; o.n++; o.sum += Math.abs(cost);
  }
  return Object.values(out).sort((a, b) => b.sum - a.sum);
}

/* ---- Arbeitstage ---- */
const LAENDER = { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' };
function holidays(y, land) {
  const e = easter(y), l = [`${y}-01-01`, addDays(e, -2), addDays(e, 1), `${y}-05-01`, addDays(e, 39), addDays(e, 50), `${y}-10-03`, `${y}-12-25`, `${y}-12-26`], on = (s, d) => { if (s.split(' ').includes(land)) l.push(d); };
  on('BW BY ST', `${y}-01-06`); on('BE MV', `${y}-03-08`); on('BW BY HE NW RP SL', addDays(e, 60)); on('SL', `${y}-08-15`); on('TH', `${y}-09-20`);
  on('BB HB HH MV NI SN ST SH TH', `${y}-10-31`); on('BW BY NW RP SL', `${y}-11-01`);
  if (land === 'SN') { let d = `${y}-11-22`; while (toDate(d).getDay() !== 3) d = addDays(d, -1); l.push(d); }
  if (land === 'BE' && +y === 2025) l.push('2025-05-08');
  return new Set(l);
}
/* Zählt die Arbeitstage und zieht Feiertage, Urlaub, Krankheit und Auswärtstage ab. */
/* Der Arbeitsweg gilt für alle Jahre, außer ein Jahr hat einen eigenen. */
const wayOf = (state, year) => state.tax.years[year]?.way || state.tax.way;
function workDays(state, year) {
  const w = wayOf(state, year), o = state.tax.years[year] || {}, trips = state.tax.trips.filter(t => t.date.slice(0, 4) === String(year)).reduce((a, t) => a + t.n, 0);
  if (!w) return null;
  const free = holidays(+year, w.land); let d = [w.from, o.from, `${year}-01-01`].filter(Boolean).sort().pop(), n = 0;
  const end = [w.until, o.until, `${year}-12-31`].filter(Boolean).sort()[0];
  for (; d <= end; d = addDays(d, 1)) if (w.days.includes(toDate(d).getDay()) && !free.has(d)) n++;
  const all = n, off = o.off ?? w.off ?? 0, ill = o.ill || 0;
  n = Math.max(0, n - off - ill - trips);
  const ho = o.ho ?? Math.min(n, Math.round(n * w.ho / (w.days.length || 1)));
  return { all, off, ill, trips, ho, office: o.office ?? Math.max(0, n - ho), own: o.office != null || o.ho != null };
}
const wayCost = (km, days, p) => { const k = Math.floor(km); return days * (Math.min(k, 20) * p.km[0] + Math.max(0, k - 20) * p.km[1]); };
/* Dienstreise, Hochschule, Berufsschule: 30 Cent je gefahrenem Kilometer plus Verpflegungspauschale. */
function tripCost(t) {
  const drive = Math.round((t.multi ? 1 : t.n) * t.km * 2 * FLAT.trip);
  const meal = t.multi ? (t.n > 1 ? 2 * FLAT.meal + (t.n - 2) * FLAT.mealFull : t.long ? FLAT.meal : 0) : t.long ? t.n * FLAT.meal : 0;
  return { drive, meal, other: t.other || 0, back: t.back || 0, sum: Math.max(0, drive + meal + (t.other || 0) - (t.back || 0)) };
}

/* ---- Tarif ---- */
function incomeTax(zve, p) {
  const x = Math.max(0, Math.floor(zve)); let s;
  if (x <= p.gf) s = 0;
  else if (x <= p.z2) { const y = (x - p.gf) / 1e4; s = (p.a[0] * y + p.a[1]) * y; }
  else if (x <= p.z3) { const z = (x - p.z2) / 1e4; s = (p.b[0] * z + p.b[1]) * z + p.b[2]; }
  else s = x <= p.z4 ? .42 * x - p.c : .45 * x - p.d;
  return Math.floor(s + 1e-9);
}
const soliOf = (est, p) => est <= p.soli ? 0 : Math.floor(Math.min(est * .055, (est - p.soli) * .119));
/* Zumutbare Belastung, stufenweise, ledig ohne Kinder. Cent. */
const ownShare = g => Math.round(Math.min(g, 1534000) * .05 + Math.max(0, Math.min(g, 5113000) - 1534000) * .06 + Math.max(0, g - 5113000) * .07);

/* Anteil eines Postens, der im Steuerjahr zählt. */
function itemValue(t, x, year) {
  const cost = Math.round(-t.amount * (x.share ?? 100) / 100), y = +t.date.slice(0, 4);
  if (x.k === 'arbeitsmittel' && x.years > 1 && -t.amount > FLAT.gwg) {
    const m0 = +t.date.slice(5, 7) - 1, total = x.years * 12, a = Math.max(0, (year - y) * 12 - m0), b = Math.min(total, (year - y + 1) * 12 - m0);
    return b > a ? Math.round(cost * b / total) - Math.round(cost * a / total) : 0;
  }
  if (y !== +year) return 0;
  if (x.k === 'handwerk') return x.labor ?? 0;
  if (x.k === 'haushalt') return x.labor ?? cost;
  return TAX[x.k].inc ? t.amount : cost;
}
function taxItems(state, year) {
  const out = {}, net = taxNet(state);
  /* extra: Beträge, die nur für die Steuer zählen und keine Ausgabe in der App sind, etwa aus der Nebenkostenabrechnung. */
  for (const t of [...state.tx, ...state.tax.extra]) {
    if (t.date.slice(0, 4) > String(year)) continue; const amount = net(t); if (!amount) continue;
    const x = taxOf(state, t); if (!x) continue;
    /* Wer das Geld zurückbekommt, hat keine Kosten. Tickets kürzt die App stattdessen beim Arbeitsweg. */
    if (t.amount < 0 && x.k !== 'oepnv' && isBack(state, t)) continue;
    const v = itemValue(amount === t.amount ? t : { ...t, amount }, x, year), same = t.date.slice(0, 4) === String(year);
    if (v || same) (out[x.k] ||= []).push({ t, x, v, open: x.k === 'handwerk' && x.labor == null });
  }
  return out;
}
/* Lohn aus der Lohnsteuerbescheinigung oder, bis sie da ist, aus einer Monatsabrechnung hochgerechnet. */
function wages(state, year, p) {
  let l = state.tax.years[year]?.pay; const slips = !l || l.month ? slipYear(state, year) : null; if (!l && !slips) return null;
  const all = bonusYear(state, year); let bon = all;
  /* Eingelesene Abrechnungen gehen vor einer hochgerechneten Monatsangabe. Sonderzahlungen darin sind schon mitgezählt. */
  if (slips) { l = { ...slips, month: true, n: 1, extra: 0 }; bon = bonusYear({ ...state, tx: state.tx.filter(t => !t.bonus || !(t.slip || (slips.all ? t.date.slice(0, 7) <= slips.last : slips.list.includes(t.date.slice(0, 7))))) }, year); }
  const f = l.month ? l.n : 1, g = k => Math.round((l[k] || 0) * f), months = slips ? 12 : l.n || 12;
  /* Sonderzahlungen kommen aus den Buchungen, eine von Hand eingetragene Summe geht vor. In der Jahresbescheinigung stecken sie schon drin. */
  const extra = l.month ? l.extra || bon.gross : 0, base = g('gross'), gross = base + extra, cut = extra ? bonusCut(base, extra, p, l.kist, wayOf(state, year)?.land) : { lst: 0, soli: 0, kist: 0 };
  const est = (k, bbg) => l[k] == null ? Math.round(Math.min(gross, bbg * months) * p.sv[k]) : g(k) + Math.round(Math.max(0, Math.min(gross, bbg * months) - Math.min(base, bbg * months)) * p.sv[k]);
  return { gross, extra, lst: g('lst') + cut.lst, soli: g('soli') + cut.soli, kist: g('kist') + cut.kist, rv: est('rv', p.bbg[0]), av: est('av', p.bbg[0]), kv: est('kv', p.bbg[1]), pv: est('pv', p.bbg[1]), way: l.way != null && !l.month ? l.way : all.way, slips, subst: g('subst'), final: !l.month, guessed: ['rv', 'av', 'kv', 'pv'].some(k => l[k] == null) };
}
function taxYear(state, year) {
  const p = taxParams(year), items = taxItems(state, year), Y = state.tax.years[year] || {}, sum = {}, r = { p, items, sum };
  for (const k in items) sum[k] = items[k].reduce((a, i) => a + i.v, 0);
  if (items.telefon) { const m = {}; let own = 0; for (const i of items.telefon) if (i.x.share != null) own += i.v; else { const k = i.t.date.slice(0, 7); m[k] = (m[k] || 0) + i.v; } sum.telefon = own + Object.values(m).reduce((a, v) => a + Math.min(FLAT.phone[1], Math.round(v * FLAT.phone[0])), 0); }
  if (items.zweit) { const m = {}; for (const i of items.zweit) { const k = i.t.date.slice(0, 7); m[k] = (m[k] || 0) + i.v; } sum.zweit = Object.values(m).reduce((a, v) => a + Math.min(FLAT.flat2, v), 0); }
  const pay = r.pay = wages(state, year, p), w = wayOf(state, year), d = r.days = workDays(state, year);
  /* Arbeitsweg: Pauschale oder Tickets, was höher ist. */
  const flat = d && w.km ? Math.min(wayCost(w.km, d.office, p), w.car ? Infinity : FLAT.notCar) : 0, tick = sum.oepnv || 0;
  const back = pay ? pay.way : bonusYear(state, year).way;
  r.way = { flat, tick, back, useTick: tick > flat, val: Math.max(0, Math.max(flat, tick) - back) };
  r.ho = d ? Math.min(d.ho, p.hoDays) * p.ho : 0;
  r.trips = state.tax.trips.filter(t => t.date.slice(0, 4) === String(year)).map(t => ({ t, ...tripCost(t) }));
  r.tripSum = r.trips.reduce((a, t) => a + t.sum, 0);
  r.konto = pay || d ? Math.max(0, FLAT.konto - (sum.konto || 0)) : 0;
  r.wk = r.way.val + r.ho + r.tripSum + r.konto + Object.keys(sum).filter(k => TAX[k].grp === 'wk').reduce((a, k) => a + sum[k], 0);
  r.union = sum.verband || 0;
  r.wkUsed = p.unionExtra ? Math.max(p.wk, r.wk) + r.union : Math.max(p.wk, r.wk + r.union);
  r.wkPlus = r.wkUsed - p.wk;
  const dienst = Math.min(FLAT.dienst[1], Math.round((sum.haushalt || 0) * FLAT.dienst[0])), hand = Math.min(FLAT.handwerk[1], Math.round((sum.handwerk || 0) * FLAT.handwerk[0]));
  r.house = dienst + hand; r.party = Math.round(Math.min(p.partei, sum.partei || 0) / 2);
  if (pay) {
    const eink = Math.max(0, pay.gross - r.wkUsed), basic = Math.round(pay.kv * .96) + pay.pv;
    r.eink = eink;
    r.pension = Math.max(0, Math.round(Math.min(p.rvMax, 2 * pay.rv + (sum.basisrente || 0)) * p.rvPart) - pay.rv);
    r.care = Math.max(basic, Math.min(FLAT.other, basic + pay.av + (sum.vorsorge || 0)));
    r.otherLost = basic >= FLAT.other;
    r.gift = Math.min(sum.spende || 0, Math.round(eink * .2));
    r.special = Math.max(FLAT.sa, r.gift + pay.kist);
    r.own = ownShare(eink); r.burden = Math.max(0, (sum.krankheit || 0) - r.own);
    const zve = r.zve = Math.max(0, eink - r.pension - r.care - r.special - r.burden), calc = z => incomeTax(z / 100, p) * 100;
    /* Elterngeld, Krankengeld und Ähnliches erhöhen nur den Steuersatz. */
    r.tariff = pay.subst ? Math.floor(zve / 100 * (calc(zve + pay.subst) / (zve + pay.subst))) * 100 : calc(zve);
    r.est = Math.max(0, r.tariff - r.party - r.house);
    r.soli = soliOf(r.est, p); r.kist = pay.kist ? Math.floor(r.est * (['BW', 'BY'].includes(w?.land) ? .08 : .09)) : 0;
    r.base = pay.lst + pay.soli + pay.kist - r.est - r.soli - r.kist;
    r.marginal = (incomeTax(zve / 100 + 100, p) - incomeTax(zve / 100, p)) / 100;
    /* Kapitalerträge: 25 Prozent oder der eigene Steuersatz, was günstiger ist. */
    const K = r.K = typeof capFor === 'function' ? capFor(state, year) : Y.cap; r.cap = 0;
    if (K) { const over = Math.max(0, K.gain - p.saver), own = calc(zve + over) - calc(zve), flat = Math.round(over * .25 * 1.055), back = K.tax - Math.min(own, flat); r.capOwn = own < flat && over > 0; r.cap = K.abroad ? back : Math.max(0, back); }
    r.refund = r.base + r.cap;
  }
  r.must = !!(pay?.subst > 41000 || r.K?.abroad);
  r.noDoc = Object.values(items).flat().filter(i => !i.t.docs?.length && !i.t.rid && i.v > 0 && !TAX[i.x.k].inc).length;
  return r;
}

/* Ältere Jahre, deren letzte Frist in den nächsten 60 Tagen ausläuft. refund ist null, solange zu dem Jahr kein Lohn eingetragen ist. Bringt die Erklärung nichts, bleibt es still.
   Das letzte Jahr meldet die Steuerseite ohnehin. */
function taxEnding(state, today) {
  const out = [];
  for (let y = firstTaxYear; y < +today.slice(0, 4) - 1; y++) {
    const { frei } = taxParams(y), left = daysBetween(today, frei); if (left < 0 || left > 60 || state.tax.years[y]?.done) continue;
    const r = taxYear(state, y); if (!r.pay || r.refund > 2000) out.push({ y, left, frei, refund: r.pay ? r.refund : null });
  }
  return out;
}

/* ---- Kurze Fragen: Was gab es in diesem Jahr? k ist die Art, a die Aktion bei „Ja“ ---- */
const FRAGEN = [
  ['weg', 'Bist du zur Arbeit gefahren oder hast du zu Hause gearbeitet?', 'Einmal eintragen, die Tage zählt die App.', 'tax-way'],
  ['auswaerts', 'Warst du für die Arbeit unterwegs, auf einer Schulung oder an der Hochschule?', 'Hin- und Rückweg und Verpflegung zählen.', 'tax-trips'],
  ['arbeitsmittel', 'Hast du etwas für die Arbeit gekauft, zum Beispiel Laptop, Monitor oder Fachbuch?', '', ''],
  ['fortbildung', 'Hast du Kurse, Prüfungen oder den Semesterbeitrag selbst bezahlt?', '', ''],
  ['telefon', 'Nutzt du dein eigenes Handy oder Internet auch für die Arbeit?', '', ''],
  ['verband', 'Bist du in einer Gewerkschaft oder einem Berufsverband?', '', ''],
  ['umzug', 'Bist du wegen der Arbeit umgezogen?', '', ''],
  ['zweit', 'Hast du wegen der Arbeit eine zweite Wohnung?', '', ''],
  ['haushalt', 'Wohnst du zur Miete und hast eine Nebenkostenabrechnung?', 'Hausmeister, Reinigung und Winterdienst stehen dort als haushaltsnahe Dienste.', ''],
  ['handwerk', 'Hattest du Handwerker, einen Schornsteinfeger oder eine Heizungswartung?', '', ''],
  ['spende', 'Hast du gespendet?', '', ''],
  ['vorsorge', 'Zahlst du eine Haftpflicht, Unfall- oder Berufs\u00adunfähigkeits\u00adversicherung?', '', ''],
  ['krankheit', 'Hattest du hohe Kosten beim Arzt, für Brille oder Zähne?', '', ''],
  ['kapital', 'Hattest du Zinsen, Dividenden oder Verkäufe im Depot?', 'Die Zahlen stehen auf der Steuerbescheinigung der Bank.', 'tax-cap']
];
/* Offen ist eine Frage nur, wenn die Antwort nicht schon in den Daten steht. */
function openQs(state, year, r = taxYear(state, year)) {
  const q = state.tax.years[year]?.q || {}, know = { weg: !!r.days, auswaerts: r.trips.length > 0, kapital: !!(r.K || r.items.kapital) };
  return FRAGEN.filter(([k]) => q[k] == null && !know[k] && !r.items[k]).map(([k, t, s, a]) => ({ k, t, s: s || TAX[k].hint, a }));
}

/* ---- Prüfen, was aus einer Sicherung kommt ---- */
function checkTax(o, fail) {
  const amt = v => v == null || (Number.isSafeInteger(v) && Math.abs(v) < 1e12), num = v => v == null || (Number.isFinite(v) && v >= 0 && v < 1e5), id = x => /^[a-z0-9]+$/i.test(x), docs = l => l == null || (Array.isArray(l) && l.every(d => id(d.id) && typeof d.name === 'string'));
  if (!o) return freshState().tax;
  if (!Array.isArray(o.trips) || typeof o.years !== 'object' || typeof o.rules !== 'object') fail();
  o.extra ??= []; if (!Array.isArray(o.extra)) fail();
  for (const t of o.extra) if (!id(t.id) || !validIso(t.date) || !Number.isSafeInteger(t.amount) || typeof t.note !== 'string' || !t.tax?.k || !checkTxTax(t)) fail();
  for (const k of Object.values(o.rules)) if (k !== '' && !Object.hasOwn(TAX, k)) fail();
  for (const t of o.trips) if (!id(t.id) || !validIso(t.date) || typeof t.name !== 'string' || !(Number.isInteger(t.n) && t.n > 0 && t.n < 400) || !num(t.km) || !amt(t.other) || !amt(t.back)) fail();
  for (const [y, v] of Object.entries(o.years)) if (!/^20\d\d$/.test(y) || ![v.off, v.ill, v.ho, v.office].every(num) || !Object.values(v.pay || {}).every(x => typeof x === 'boolean' || amt(x)) || !Object.values(v.cap || {}).every(x => typeof x === 'boolean' || amt(x)) || !docs(v.docs) || (v.from && !validIso(v.from)) || (v.until && !validIso(v.until)) || !Object.entries(v.q || {}).every(([k, x]) => FRAGEN.some(f => f[0] === k) && (x === 0 || x === 1)) || !Object.values(v.pot || {}).every(x => amt(x) && x >= 0)) fail();
  for (const w of [o.way, ...Object.values(o.years).map(v => v.way)]) if (w && (!Object.hasOwn(LAENDER, w.land) || !num(w.km) || !num(w.ho) || !num(w.off) || !Array.isArray(w.days) || !w.days.every(d => d >= 0 && d <= 6) || (w.from && !validIso(w.from)) || (w.until && !validIso(w.until)))) fail();
  return o;
}
const checkTxTax = t => (!t.tax || ((t.tax.k === '' || Object.hasOwn(TAX, t.tax.k)) && [t.tax.share, t.tax.labor, t.tax.years].every(v => v == null || (Number.isSafeInteger(v) && v >= 0)))) && (!t.docs || (Array.isArray(t.docs) && t.docs.every(d => /^[a-z0-9]+$/i.test(d.id) && typeof d.name === 'string')));
if (typeof module !== 'undefined') { module.exports = { TAXYEARS, TAX, TAXQ, FLAT, LAENDER, taxParams, guessTax, taxOf, taxAsk, taxNet, taxEnding, easter, holidays, workDays, wayCost, tripCost, incomeTax, soliOf, ownShare, taxItems, taxYear, wayOf, FRAGEN, openQs, checkTax, checkTxTax }; Object.assign(globalThis, module.exports); }
