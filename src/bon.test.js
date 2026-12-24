const { test } = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'); require('./steuer.js'); require('./sonder.js'); require('./vermoegen.js'); require('./einblick.js'); require('./lesen.js'); const B = require('./bon.js'), W = require('./lohn.js');
const page = s => s.replace(/^\n/, '').split('\n').flatMap((t, y) => [...t.matchAll(/\S+(?: \S+)*/g)].map(m => ({ s: m[0], x: m.index * 6, x2: (m.index + m[0].length) * 6, y: y * 11, h: 9 })));
const T = '2026-12-23', read = s => W.readPages([page(s)], T)[0], pick = (o, ...k) => k.map(x => o[x]);
/* Nachgebaute Abrechnungen mit erfundenen Zahlen, im Aufbau verbreiteter Banken und Broker. */
const TR = `
TRADE REPUBLIC BANK GMBH                                       DATUM   14.03.2026
WERTPAPIERABRECHNUNG
ÜBERSICHT
Market-Order Kauf am 12.03.2026, um 10:12 Uhr (Europe/Berlin).
POSITION                                ANZAHL        PREIS          BETRAG
Core MSCI World UCITS ETF               10,5 Stk.     80,00 EUR      840,00 EUR
ISIN: IE00B4L5Y983
GESAMT                                                               840,00 EUR
ABRECHNUNG
Fremdkostenzuschlag                                                  -1,00 EUR
GESAMT                                                               -841,00 EUR
BUCHUNG
VERRECHNUNGSKONTO          WERTSTELLUNG          BETRAG
DE00 0000 0000 0000 0000   16.03.2026            -841,00 EUR`;
const ING = `
Direkt-Depot Nr.: 0000000000                         Datum: 05.05.2026
Wertpapierabrechnung Verkauf
ISIN (WKN)                    DE0007236101 (723610)
Wertpapierbezeichnung         Siemens AG
Nominale                      Stück 5,00000
Kurs                          EUR 200,00
Handelsplatz                  XETRA
Ausführungstag / -zeit        04.05.2026 um 15:30:11 Uhr
Kurswert                      EUR 1.000,00
Provision                     EUR 7,40
Kapitalertragsteuer 25,00 %   EUR 50,00
Solidaritätszuschlag 5,50 %   EUR 2,75
Endbetrag zu Ihren Gunsten    EUR 939,85
Valuta                        06.05.2026`;
const DKB = `
Wertpapier Abrechnung Kauf
Nominale              Wertpapierbezeichnung                       ISIN           (WKN)
Stück 12              FTSE ALL-WORLD U.ETF                        IE00B3RBWM25   (A1JX52)
Schlusstag/-Zeit      02.02.2026 09:04:11
Ausführungskurs       110,50 EUR
Kurswert                                                          1.326,00- EUR
Provision                                                         10,00- EUR
Ausmachender Betrag                                               1.336,00- EUR
Den Betrag buchen wir mit Wertstellung 04.02.2026 zu Lasten des Kontos.`;
const DIV = `
Dividendengutschrift
Nominale              Wertpapierbezeichnung                       ISIN           (WKN)
Stück 12              SIEMENS AG NAMENS-AKTIEN                    DE0007236101   (723610)
Zahlbarkeitstag       16.02.2026          Dividende pro Stück     5,20 EUR
Bestandsstichtag      12.02.2026
Dividendengutschrift  62,40 EUR
Brutto                                                            62,40+ EUR
Kapitalertragsteuer 25 % auf 62,40 EUR                            15,60- EUR
Solidaritätszuschlag 5,5 % auf 15,60 EUR                          0,85- EUR
Ausmachender Betrag                                               45,95+ EUR`;
test('ISIN: Prüfziffer', () => { a.equal(B.isinOk('IE00B4L5Y983'), true); a.equal(B.isinOk('IE00B4L5Y984'), false); a.equal(B.findIsin('Konto DE00 0000, ISIN: DE0007236101 (723610)').s, 'DE0007236101'); });
test('Stückzahlen in beiden Schreibweisen', () => { a.deepEqual(['10,5', '1.250', '0.123456', '1.250,75', '7'].map(B.units), [10.5, 1250, .123456, 1250.75, 7]); });
test('Kauf mit Fremdkosten', () => { const o = read(TR); a.deepEqual(pick(o, 'kind', 't', 'isin', 'n', 'v', 'fee', 'tax', 'd', 'diff'), ['trade', 'kauf', 'IE00B4L5Y983', 10.5, 84000, 100, 0, '2026-03-12', 0]); a.equal(o.name, 'Core MSCI World UCITS ETF'); });
test('Verkauf mit Steuerabzug', () => { const o = read(ING); a.deepEqual(pick(o, 't', 'isin', 'n', 'v', 'fee', 'tax', 'd', 'diff', 'name'), ['verkauf', 'DE0007236101', 5, 100000, 740, 5275, '2026-05-04', 0, 'Siemens AG']); });
test('Kauf mit nachgestelltem Minus', () => { const o = read(DKB); a.deepEqual(pick(o, 't', 'n', 'v', 'fee', 'd', 'diff'), ['kauf', 12, 132600, 1000, '2026-02-02', 0]); a.match(o.name, /FTSE ALL-WORLD/); });
test('Dividende', () => { const o = read(DIV); a.deepEqual(pick(o, 't', 'isin', 'n', 'v', 'tax', 'd', 'diff'), ['div', 'DE0007236101', null, 6240, 1645, '2026-02-16', 0]); });
test('Vorabpauschale', () => { const o = read(`
Vorabpauschale für das Jahr 2025
Core MSCI World UCITS ETF                ISIN: IE00B4L5Y983
Vorabpauschale                                        12,40 EUR
Kapitalertragsteuer                                   2,17 EUR
Datum 02.01.2026`); a.deepEqual(pick(o, 't', 'v', 'tax', 'd', 'n'), ['vorab', 1240, 217, '2026-01-02', null]); });
test('Kontoauszug und Gehalt bleiben, was sie sind', () => {
  const o = read(`
Kontoauszug 3/2026                        Musterbank
Buchungstag   Valuta      Buchungstext                         Betrag EUR
                          Alter Kontostand                       1.000,00+
02.03.        02.03.      Dividende Siemens ISIN DE0007236101       45,95+
05.03.        05.03.      REWE Markt                                20,00-
                          Neuer Kontostand vom 31.03.2026        1.025,95+`); a.equal(o.kind, 'konto'); a.equal(o.rows.length, 2);
});
test('Zuordnung zum vorhandenen Posten', () => {
  const s = Object.assign(C.freshState(), { assets: [{ id: 'a', name: 'MSCI World', kind: 'depot', vals: [{ d: T, v: 1 }] }, { id: 'b', name: 'Siemens', kind: 'depot', isin: 'DE0007236101', vals: [{ d: T, v: 1 }] }] });
  a.equal(B.matchAsset(s, read(TR)).id, 'a'); a.equal(B.matchAsset(s, read(ING)).id, 'b'); a.equal(B.matchAsset(s, read(DKB)), null); a.deepEqual(['Siemens AG', 'Core MSCI World UCITS ETF', 'Euro Government Bond ETF'].map(B.guessArt), ['aktie', 'etf', 'fonds']);
});
test('Kassenbon: Summe, Datum, Geschäft', () => {
  const o = read(`
          REWE Markt GmbH
        Musterstraße 1, 70000 Stuttgart
          UID Nr.: DE000000000
                                  EUR
BANANEN                          1,79 B
HAFERMILCH                       2,29 B
PFAND 0,25                       0,25 A
--------------------------------------
SUMME                    EUR     4,33
Geg. EC-Cash             EUR     4,33
Steuer %      Netto      Steuer      Brutto
B= 7,0%        3,81        0,27        4,08
22.12.2026     18:41     Bon-Nr.:1234`); a.deepEqual(pick(o, 'kind', 'v', 'd', 'note', 'sure'), ['bon', 433, '2026-12-22', 'REWE', true]);
  const p = read(`
Eiscafe Venezia
Marktplatz 4
2 x Cappuccino                    7,60
Zwischensumme                    12,40
Rabatt                           -1,00
Gesamtbetrag                     11,40 EUR
Bar                              20,00
Rückgeld                          8,60
inkl. 19% MwSt                    1,82
Datum 20.12.26 15:02`); a.deepEqual(pick(p, 'v', 'd', 'note'), [1140, '2026-12-20', 'Eiscafe Venezia']);
});
