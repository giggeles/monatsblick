const test = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'); require('./lohn.js'); require('./einblick.js'); const X = require('./xlsx.js');
test('Excel: Zellen, Datum, Sonderzeichen, Formeln bleiben Text', () => {
  a.equal(X.xCell({ d: '2026-01-01' }, 'A2'), '<c r="A2" s="3"><v>46023</v></c>'); a.equal(X.xCell({ e: -1250 }, 'B2'), '<c r="B2" s="2"><v>-12.5</v></c>'); a.match(X.xCell('=1+1 <b> & "x"', 'C2'), /inlineStr.*=1\+1 &lt;b&gt; &amp; &quot;x&quot;/); a.equal(X.xCell('', 'A1'), ''); a.equal(X.colName(27), 'AB');
});
test('Excel: Blätter aus den Beispieldaten, leere fehlen, Summen stimmen', () => {
  const s = C.demoState('2026-12-23'), b = X.bookOf(s, '2026-12-23'), n = b.map(x => x.name); a.ok(n.includes('Buchungen') && n.includes('Monate') && n.includes('Fixkosten') && n.includes('Vermögen')); a.equal(b[0].rows.length, s.tx.length);
  a.equal(b[0].rows.reduce((t, r) => t + r[1].e, 0), b[1].rows.reduce((t, r) => t + r[1].e - r[2].e - r[3].e, 0)); a.deepEqual(X.bookOf(C.freshState(), '2026-12-23'), []);
  const f = X.xlsxFiles(b); a.equal(f.filter(x => x[0].startsWith('xl/worksheets/')).length, b.length); for (const [, c] of f) a.equal((c.match(/<row /g) || []).length, (c.match(/<\/row>/g) || []).length);
});
