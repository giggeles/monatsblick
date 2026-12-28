/* Excel-Datei ohne fremde Bibliothek: ein Zip mit den nötigen XML-Teilen. Ohne Oberfläche.
   Ein Blatt ist { name, head: [Titel], rows: [[Wert]], w: [Breite] }. Werte: Text, Zahl, { e: Cent }, { d: 'JJJJ-MM-TT' }, { p: Anteil }. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./core.js'), require('./steuer.js'), require('./sonder.js'), require('./vermoegen.js'), require('./depot.js'));
const xEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
/* Ein XML-Element. Eigenschaften werden geschützt, Inhalte sind schon fertiges XML. */
const xEl = (name, props = {}, ...inner) => { const start = name + Object.entries(props).map(([k, v]) => ` ${k}="${xEsc(v)}"`).join(''), body = inner.flat().join(''); return body ? `<${start}>${body}</${name}>` : `<${start}/>`; };
const colName = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
/* Aussehen der Zellen, die Nummer ist die Stelle in dieser Liste: normal, Überschrift, Euro, Datum, Anteil. */
const XLOOK = [{}, { bold: 1 }, { fmt: '#,##0.00\\ "€"' }, { fmt: 'dd\\.mm\\.yyyy' }, { fmt: '0.00%' }], [, XHEAD, XEURO, XDAY, XSHARE] = XLOOK.keys();
const textCell = (ref, text, s) => xEl('c', { r: ref, ...(s ? { s } : {}), t: 'inlineStr' }, xEl('is', {}, xEl('t', { 'xml:space': 'preserve' }, xEsc(text)))), numCell = (ref, n, s) => xEl('c', { r: ref, ...(s ? { s } : {}) }, xEl('v', {}, String(n)));
function xCell(v, ref) {
  if (v == null || v === '') return ''; if (typeof v === 'number') return numCell(ref, v); if (typeof v !== 'object') return textCell(ref, v);
  if ('e' in v) return v.e == null ? '' : numCell(ref, v.e / 100, XEURO);
  /* Excel zählt Tage seit dem 30.12.1899. */
  if ('d' in v) return v.d ? numCell(ref, daysBetween('1899-12-30', v.d), XDAY) : '';
  return numCell(ref, v.p, XSHARE);
}
const XTYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.', XNS = 'http://schemas.openxmlformats.org/', XMAIN = XNS + 'spreadsheetml/2006/main', XLINKS = XNS + 'officeDocument/2006/relationships';
function sheetXml({ head, rows, w = [] }) {
  const line = (n, cells) => xEl('row', { r: n }, cells), last = `${colName(head.length - 1)}${rows.length + 1}`;
  return xEl('worksheet', { xmlns: XMAIN },
    /* Die Überschriften bleiben beim Scrollen stehen. */
    xEl('sheetViews', {}, xEl('sheetView', { workbookViewId: 0 }, xEl('pane', { ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen' }))),
    xEl('cols', {}, head.map((_, i) => xEl('col', { min: i + 1, max: i + 1, width: w[i] || 14, customWidth: 1 }))),
    xEl('sheetData', {}, line(1, head.map((t, i) => textCell(colName(i) + 1, t, XHEAD))), rows.map((r, n) => line(n + 2, r.map((v, i) => xCell(v, colName(i) + (n + 2)))))),
    rows.length ? xEl('autoFilter', { ref: `A1:${last}` }) : '');
}
function stylesXml() {
  const own = XLOOK.filter(l => l.fmt), id = l => l.fmt ? 164 + own.indexOf(l) : 0, font = bold => xEl('font', {}, bold ? xEl('b') : '', xEl('sz', { val: 11 }), xEl('name', { val: 'Calibri' })), list = (name, items) => xEl(name, { count: items.length }, items), plain = { numFmtId: 0, fontId: 0, fillId: 0, borderId: 0 };
  return xEl('styleSheet', { xmlns: XMAIN }, list('numFmts', own.map(l => xEl('numFmt', { numFmtId: id(l), formatCode: l.fmt }))), list('fonts', [font(), font(1)]),
    /* Zwei Füllungen und ein leerer Rahmen sind Pflicht, sonst meldet Excel einen Fehler. */
    list('fills', ['none', 'gray125'].map(t => xEl('fill', {}, xEl('patternFill', { patternType: t })))), list('borders', [xEl('border', {}, ['left', 'right', 'top', 'bottom', 'diagonal'].map(x => xEl(x)))]), list('cellStyleXfs', [xEl('xf', plain)]),
    list('cellXfs', XLOOK.map(l => xEl('xf', { ...plain, numFmtId: id(l), fontId: l.bold ? 1 : 0, xfId: 0, ...(l.fmt ? { applyNumberFormat: 1 } : {}), ...(l.bold ? { applyFont: 1 } : {}) }))), list('cellStyles', [xEl('cellStyle', { name: 'Normal', xfId: 0, builtinId: 0 })]));
}
function xlsxFiles(sheets) {
  const parts = sheets.map((s, i) => ({ id: `blatt${i + 1}`, file: `worksheets/sheet${i + 1}.xml`, kind: 'worksheet', xml: sheetXml(s), title: s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) })), all = [...parts, { id: 'aussehen', file: 'styles.xml', kind: 'styles', xml: stylesXml() }];
  const links = l => xEl('Relationships', { xmlns: XNS + 'package/2006/relationships' }, l.map(x => xEl('Relationship', { Id: x.id, Type: `${XLINKS}/${x.kind}`, Target: x.file })));
  const files = {
    '[Content_Types].xml': xEl('Types', { xmlns: XNS + 'package/2006/content-types' }, xEl('Default', { Extension: 'rels', ContentType: 'application/vnd.openxmlformats-package.relationships+xml' }), xEl('Default', { Extension: 'xml', ContentType: 'application/xml' }), xEl('Override', { PartName: '/xl/workbook.xml', ContentType: XTYPE + 'sheet.main+xml' }), all.map(x => xEl('Override', { PartName: '/xl/' + x.file, ContentType: `${XTYPE}${x.kind}+xml` }))),
    '_rels/.rels': links([{ id: 'mappe', kind: 'officeDocument', file: 'xl/workbook.xml' }]),
    'xl/workbook.xml': xEl('workbook', { xmlns: XMAIN, 'xmlns:r': XLINKS }, xEl('sheets', {}, parts.map((x, i) => xEl('sheet', { name: x.title, sheetId: i + 1, 'r:id': x.id })))),
    'xl/_rels/workbook.xml.rels': links(all)
  };
  for (const x of all) files['xl/' + x.file] = x.xml;
  return Object.entries(files).map(([name, xml]) => [name, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + xml]);
}
/* Was in die Datei kommt. Leere Bereiche bekommen kein Blatt. */
function bookOf(state, today) {
  const e = v => ({ e: v }), d = v => ({ d: v }), acc = id => id ? state.assets.find(a => a.id === id)?.name || '' : 'Girokonto', by = (a, b) => a.date < b.date ? -1 : 1, per = {};
  for (const t of state.tx) { const m = per[periodOf(t.date, startOf(state))] ||= { in: 0, out: 0, save: 0 }; if (INCOME.includes(t.cat)) m.in += t.amount; else if (t.cat === 'sparen') m.save -= t.amount; else m.out -= t.amount; }
  const wealth = wealthAt(state, today), l = [
    { name: 'Buchungen', head: ['Datum', 'Betrag', 'Text', 'Kategorie', 'Konto', 'Regelmäßig', 'Steuer'], w: [12, 13, 34, 22, 18, 12, 26], rows: [...state.tx].sort(by).map(t => { const x = taxOf(state, t); return [d(t.date), e(t.amount), t.note, CATS[t.cat], acc(t.acc), t.rid ? 'ja' : '', x ? TAX[x.k].name : '']; }) },
    { name: 'Monate', head: ['Monat', 'Eingenommen', 'Ausgegeben', 'Gespart', 'Bleibt'], w: [12, 15, 15, 15, 15], rows: Object.keys(per).sort().map(k => { const m = per[k]; return [`${k.slice(5)}.${k.slice(0, 4)}`, e(m.in), e(m.out), e(m.save), e(m.in - m.out - m.save)]; }) },
    { name: 'Fixkosten', head: ['Name', 'Betrag', 'Wie oft', 'Im Monat', 'Kategorie', 'Nächster Termin', 'Endet'], w: [28, 13, 18, 13, 22, 16, 12], rows: state.rec.map(r => [r.name, e(r.amount), FREQ[r.freq], e(Math.round(perMonth(r))), CATS[r.cat], r.until ? '' : d(r.next), d(r.until || '')]) },
    { name: 'Gehalt', head: ['Monat', 'Brutto', 'Lohnsteuer', 'Soli', 'Kirchensteuer', 'Rente', 'Krankenkasse', 'Pflege', 'Arbeitslosigkeit', 'Ausgezahlt'], w: [12, 13, 13, 11, 13, 13, 13, 13, 15, 13], rows: Object.entries(state.pays).sort(([a], [b]) => a < b ? -1 : 1).map(([k, p]) => [`${k.slice(5)}.${k.slice(0, 4)}`, ...['gross', 'lst', 'soli', 'kist', 'rv', 'kv', 'pv', 'av', 'out'].map(x => e(p[x]))]) },
    { name: 'Vermögen', head: ['Posten', 'Art', 'Wert', 'Bank'], w: [30, 24, 15, 22], rows: wealth.map(x => [x.name, KIND[x.kind], e(x.v), x.a?.bank || '']) },
    { name: 'Depot Umsätze', head: ['Datum', 'Posten', 'Art', 'Stück', 'Betrag', 'Gebühr', 'Steuer', 'ISIN'], w: [12, 30, 28, 12, 14, 12, 12, 16], rows: [...state.trades].sort((a, b) => a.d < b.d ? -1 : 1).map(t => { const a = state.assets.find(a => a.id === t.a); return [d(t.d), a?.name || '', t.o ? 'Anfangsbestand' : TRADE[t.t], t.n || '', e(t.v), e(t.fee || null), e(t.tax || null), a?.isin || '']; }) },
    { name: 'Sparziele', head: ['Ziel', 'Gespart', 'Zielbetrag'], w: [28, 15, 15], rows: state.goals.map(g => [g.name, e(goalInfo(state, g, today).saved), e(g.target)]) }];
  return l.filter(s => s.rows.length);
}
if (typeof module !== 'undefined') { module.exports = { xlsxFiles, bookOf, xCell, colName }; Object.assign(globalThis, module.exports); }
