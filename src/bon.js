/* Wertpapierabrechnungen und Kassenbons lesen. Ohne Oberfläche. Die Zeilen und Beträge liefert lesen.js.
   Auch hier gibt es keine Vorlage je Bank: Gesucht werden die Wörter, die auf jeder Abrechnung stehen, und am Ende muss die Rechnung aufgehen. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./depot.js'), require('./lesen.js'));
/* Prüfziffer der ISIN. Damit fallen zufällige Zeichenfolgen und Kontonummern heraus. */
function isinOk(s) {
  if (!/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(s)) return false; const d = [...s].map(c => parseInt(c, 36)).join(''); let n = 0;
  [...d].reverse().forEach((c, i) => { let x = +c; if (i % 2) { x *= 2; if (x > 9) x -= 9; } n += x; }); return n % 10 === 0;
}
const findIsin = t => { for (const m of t.matchAll(/(?<![A-Z0-9])([A-Z]{2}\s?(?:[A-Z0-9]\s?){9}\d)(?![A-Z0-9])/g)) { const s = m[1].replace(/\s/g, ''); if (isinOk(s)) return { s, raw: m[1] }; } return null; };
/* 10,5 und 1.250 und 0.123456: Bei nur einem Punkt entscheidet, ob genau drei Ziffern folgen. */
function units(s) { s = s.replace(/\s/g, ''); if (s.includes(',')) return +s.replace(/\./g, '').replace(',', '.'); return /^\d{1,3}(\.\d{3})+$/.test(s) ? +s.replace(/\./g, '') : +s; }
const NUM = '\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?', QTY = [new RegExp(`(?:stück|\\bstk\\.?|\\bst\\.?|nominale|anzahl|umsatz\\s*\\/\\s*st)\\s*:?\\s*(${NUM})(?![\\d.,]*\\s?(?:€|eur|%))`, 'i'), new RegExp(`(?<![\\d.,])(${NUM})\\s*(?:stück|stk\\b|st\\b\\.?|anteile?\\b)`, 'i')];
const KINDS = [['vorab', /vorabpauschale/i], ['div', /dividenden?(?:gutschrift|abrechnung|zahlung)|\bdividende\b|ausschüttung|ertragsgutschrift|ertragsabrechnung|erträgnisgutschrift/i], ['verkauf', /\bverkauf|wertpapierverkauf|rücknahme von (fonds)?anteilen/i], ['kauf', /\bkauf\b|wertpapierkauf|sparplan(ausführung|abrechnung|kauf)?|ausgabe von (fonds)?anteilen|\bkauf\s?(aus|am)/i]];
const TFEE = /provision|fremdkosten|fremde? (kosten|spesen)|orderentgelt|ordergebühr|ordnungsgebühr|transaktions?(entgelt|kosten)|handels(platz)?(gebühr|entgelt)|börsen(platz)?(gebühr|entgelt)|courtage|abwicklungs|grundgebühr|\bspesen\b|xetra-?(gebühr|entgelt)/i;
const TTAX = /kapitalertrags?steuer|kapst\b|solidarit|kirchensteuer/i, TNET = /ausmachender betrag|endbetrag|zu (ihren )?(lasten|gunsten)|(gesamt|abrechnungs|überweisungs|auszahlungs)betrag|buchungsbetrag|betrag zu/i, TGROSS = /kurswert|handelswert|marktwert|bruttobetrag|brutto-?\s?(dividende|ertrag|ausschüttung)|dividendenbetrag|ausschüttungsbetrag|\bbrutto\b/i;
const TDATE = [/ausführungstag|handelstag|schlusstag|ausführungsdatum|ausführung am|(kauf|verkauf|sparplan\w*) (am|vom)/i, /zahl(bar|bark)?(keits)?tag|zahltag|zahlbar|valuta|wertstellung|ex-?tag/i, /datum/i];
/* Beträge zu einer Bezeichnung: in derselben Zeile, sonst in der Zeile darunter an der gleichen Stelle. */
function amountsOf(lines, re, en) {
  const out = []; lines.forEach((l, i) => { const m = l.t.match(re); if (!m) return; const own = moneys(l, en).filter(x => x.i >= m.index), v = own.at(-1); if (v) return out.push({ ...v, i }); const x0 = l.xs[m.index], down = lines[i + 1] && moneys(lines[i + 1], en).filter(x => x.x2 > x0 - 20 && x.x < x0 + 160); if (down?.length && !/[a-zäöü]{5}/i.test(lines[i + 1].t.replace(/eur/gi, ''))) out.push({ ...down[0], i }); }); return out;
}
/* „12.03.2026, um“: Das Komma hinter dem Jahr stört beim Erkennen des Datums. */
const plainLines = pages => pages.flatMap(toLines).map(l => ({ ...l, t: l.t.replace(/(\.\d{4}),/g, '$1 ') }));
function readTrade(pages, today) {
  const lines = plainLines(pages), txt = lines.map(l => l.t).join('\n'), isin = findIsin(txt), wkn = (isin && txt.slice(txt.indexOf(isin.raw) + isin.raw.length).match(/^\s*\(?([A-Z0-9]{6})\b/)?.[1]) || txt.match(/\bWKN\b[^A-Z0-9]*([A-Z0-9]{6})\b/)?.[1];
  if (!isin && !(wkn && /kurswert|ausführungskurs|stück/i.test(txt))) return null;
  /* Die Art steht in der Überschrift, also gilt das erste Wort im Dokument. */
  const hits = KINDS.map(([k, re]) => { const i = lines.findIndex(l => re.test(l.t)); return i < 0 ? null : { k, i }; }).filter(Boolean).sort((a, b) => a.i - b.i); if (!hits.length) return null;
  const t = hits[0].k === 'kauf' && hits.some(h => h.k !== 'kauf' && h.i === hits[0].i) ? hits.find(h => h.i === hits[0].i && h.k !== 'kauf').k : hits[0].k, en = !/\d,\d{2}(?!\d)/.test(txt) && /\d\.\d{2}(?!\d)/.test(txt);
  const sum = l => l.reduce((a, x) => a + x.v, 0), first = re => amountsOf(lines, re, en)[0]?.v ?? null, uniq = l => l.filter((x, i) => !l.some((y, j) => j < i && y.v === x.v && Math.abs(y.i - x.i) < 2));
  let n = null; for (const re of QTY) { for (const l of lines) { const m = l.t.match(re), v = m && units(m[1]); if (v > 0 && !/pro stück|je stück|per stück/i.test(l.t)) { n = v; break; } } if (n) break; }
  if (!n) { const i = lines.findIndex(l => /\b(stück|nominale|anzahl)\b/i.test(l.t)), m = i >= 0 && lines[i + 1]?.t.match(new RegExp(`(?<![\\d.,])(${NUM})(?![\\d.,])`)); if (m) n = units(m[1]) || null; }
  const fee = sum(uniq(amountsOf(lines, TFEE, en))), tax = sum(uniq(amountsOf(lines, TTAX, en).filter(x => !/bemessung|verrechn|pauschbetrag|berechnungsgrundlage/i.test(lines[x.i].t))));
  const totals = amountsOf(lines, /^\W*gesamt\b/i, en); let v = first(TGROSS) ?? (totals.length > 1 || (totals.length && fee + tax === 0) ? totals[0].v : null), net = amountsOf(lines, TNET, en).at(-1)?.v ?? totals.at(-1)?.v ?? null;
  const price = first(/\b(ausführungs|abrechnungs|ausgabe|rücknahme)?(kurs|preis)\b(?!wert)/i), plus = t === 'kauf' ? 1 : -1; if (t === 'verkauf' && /verlust/i.test(txt) && !tax && net && v && net > v) net = null;
  v ??= net !== null ? net - plus * fee + (t === 'kauf' ? 0 : tax) : n && price ? Math.round(n * price) : null; if (t === 'vorab') { v = first(/vorabpauschale/i) ?? v; net = null; n = null; }
  if (!v || (['kauf', 'verkauf'].includes(t) && !n)) return null;
  const diff = net === null || t === 'vorab' ? null : v + plus * fee - (t === 'kauf' ? 0 : tax) - net;
  let d = null; for (const re of TDATE) { for (let i = 0; i < lines.length && !d; i++) { const m = lines[i].t.match(re); if (!m) continue; const own = dates(lines[i]).filter(x => x.i >= m.index - 24), x = own[0] || (lines[i + 1] && dates(lines[i + 1])[0]); if (x) d = near(x, today); } if (d) break; }
  if (!d) for (const l of lines) { const x = dates(l).find(x => x.y); if (x) { d = full(x); break; } }
  return { kind: 'trade', t, isin: isin?.s || '', wkn: wkn || '', name: nameOf(lines, isin?.raw, wkn), n: ['kauf', 'verkauf'].includes(t) ? n : null, v, fee: ['kauf', 'verkauf'].includes(t) ? fee : 0, tax: t === 'kauf' ? 0 : tax, d: d && d <= today ? d : today, diff, foreign: /\b(USD|GBP|CHF|JPY|SEK|DKK|NOK)\b/.test(txt) && !/devisenkurs|umrechnungskurs|umgerechnet/i.test(txt) };
}
const NONAME = /^(isin|wkn|nominale|stück|stk|wertpapier(bezeichnung|kennnummer|name)?|bezeichnung|position|anzahl|preis|betrag|kurs(wert)?|einheit|umsatz|datum|depot(nummer|inhaber)?|konto(nummer)?|kunden?nummer|auftrag\w*|order\w*|seite|\W)*$/i;
function nameOf(lines, isin, wkn) {
  const i = lines.findIndex(l => isin && l.t.includes(isin) || wkn && l.t.includes(wkn)); if (i < 0) return '';
  const clean = s => s.replace(isin || '\0', ' ').replace(new RegExp(`\\(?\\b${wkn || '\\0'}\\b\\)?`), ' ').replace(/\b(isin|wkn|nominale|stück|stk\.?|wertpapierbezeichnung|wertpapier|bezeichnung|verwahrart|girosammelverwahrung|wertpapierrechnung)\b/gi, ' ').replace(new RegExp(`(?:eur|€|usd)?\\s?(?:${NUM})\\s?(?:stück|stk\\.?|st\\.?|eur|€|usd|%)`, 'gi'), ' ').replace(/(eur|€)\s?[\d.,]+|(?<![\w&])\d+[.,]\d+(?!\w)/gi, ' ').replace(/[:()[\]|/]+/g, ' ').replace(/\s+/g, ' ').replace(/^\W+|\W+$/g, '').trim();
  const lab = lines.findIndex(l => /^\s*(wertpapier(bezeichnung|name)?|bezeichnung)\s*:?\s{2,}\S/i.test(l.t)); for (const k of [lab, i, i - 1, i + 1, i - 2]) { const t = lines[k] && clean(lines[k].t); if (t && t.length > 3 && /[a-zäöü]{3}/i.test(t) && !NONAME.test(t) && !/kauf\b|abrechnung|ausgeführt|dividende\b|ausschüttung|vorabpauschale|kunde|depot|konto|datum|straße|frankfurt|berlin|münchen/i.test(t)) return t.slice(0, 60).replace(/^\d+\s+(?=[A-Z])/, ''); }
  return '';
}
/* Passt das Papier zu einem Posten, den es schon gibt? Erst ISIN, dann Name. */
function matchAsset(state, o) {
  const l = state.assets.filter(a => ['depot', 'krypto'].includes(a.kind)), by = o.isin && l.find(a => a.isin === o.isin); if (by) return by;
  const w = s => norm(s).split(' ').filter(x => x.length > 2 && !['ucits', 'etf', 'acc', 'dist', 'usd', 'eur', 'inc'].includes(x)), x = w(o.name); return l.find(a => { const y = w(a.name); return !a.isin && y.length && x.length && y.filter(q => x.includes(q)).length >= Math.min(2, y.length, x.length); }) || null;
}
const guessArt = n => /anleihe|bond|treasury|geldmarkt|overnight/i.test(n) ? 'fonds' : /immo|real estate|grundbesitz|grundinvest/i.test(n) ? 'immo' : /etf|ucits|fonds|fund|index|msci|ftse|stoxx|s&p/i.test(n) ? 'etf' : 'aktie';

/* ---- Kassenbon ---- */
const BSUM = [/zu zahlen|gesamt-?\s?(betrag|summe)|endbetrag|end-?summe|rechnungsbetrag|\btotal\b/i, /^\W*(su?mme|sunme|gesamt)\b/i, /\b(ec|giro|karte(nzahlung)?|girocard|visa|mastercard|debit|kreditkarte|bezahlt)\b/i, /\bbetrag\b/i], BNO = /zwischen|teil-?summe|rabatt|ersparnis|gespart|mwst|mehrwert|\bust\b|netto|steuer|rückgeld|gegeben|\bbar\b|zurück|punkte|pfand|coupon/i;
function readBon(pages, today) {
  if (pages.length > 2) return null; const lines = plainLines(pages), txt = lines.map(l => l.t).join('\n'); if (!/su?mme|total|zu zahlen|gesamt|betrag/i.test(txt) || !/mwst|mehrwert|\bust\b|steuer|kasse|bon|beleg|quittung|rechnung|girocard|karte|\bbar\b|tse|einkauf/i.test(txt)) return null;
  const en = !/\d,\d{2}(?!\d)/.test(txt), all = lines.flatMap((l, i) => moneys(l, en).map(m => ({ ...m, i, t: l.t }))); let v = null;
  for (const re of BSUM) { const c = all.filter(m => re.test(m.t) && !BNO.test(m.t) && m.v > 0); if (c.length) { v = re === BSUM[0] || re === BSUM[1] ? c.at(-1).v : Math.max(...c.map(m => m.v)); break; } }
  if (!v) return null; const same = all.filter(m => m.v === v).length > 1;
  let d = null; for (const l of lines) for (const x of dates(l)) { const s = near(x, today); if (s && s <= today && s > addDays(today, -400)) { d = !d || x.y ? s : d; if (x.y) break; } }
  const head = lines.slice(0, 7).map(l => l.t), hit = BRANDS.find(([, re]) => head.some(t => re.test(t))) || BRANDS.find(([, re]) => lines.slice(-6).some(l => re.test(l.t))), own = head.map(t => t.replace(/[^\wäöüÄÖÜß&.' -]/g, ' ').replace(/\s+/g, ' ').trim()).find(t => /[a-zäöü]{3}/i.test(t) && !/\d{4,}|str\.|straße|tel|fax|www|rechnung|quittung|kassenbon|willkommen|uid|ust|^\W*(eur|datum)/i.test(t));
  /* Eine Summe allein macht noch keinen Bon. */
  if ([d, hit, same, /kasse|\bbon|quittung|girocard|\bec\b|mwst|mehrwertst|\btse\b|rückgeld/i.test(txt)].filter(Boolean).length < 2) return null;
  return { kind: 'bon', v, d: d || today, dated: !!d, note: hit ? hit[0] : own ? tidy(own) : '', sure: same };
}
if (typeof module !== 'undefined') { module.exports = { isinOk, findIsin, units, readTrade, matchAsset, guessArt, readBon }; Object.assign(globalThis, module.exports); }
