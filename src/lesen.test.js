const { test } = require('node:test'), a = require('node:assert/strict'), C = require('./core.js'), L = require('./lesen.js'); require('./steuer.js'); require('./sonder.js'); require('./vermoegen.js'); require('./einblick.js'); require('./lohn.js');
/* Eine Seite als Text: Spalte mal 6 Punkt, Zeile mal 11 Punkt. Zwei Leerzeichen trennen Textstücke. */
const page = s => s.replace(/^\n/, '').split('\n').flatMap((t, y) => [...t.matchAll(/\S+(?: \S+)*/g)].map(m => ({ s: m[0], x: m.index * 6, x2: (m.index + m[0].length) * 6, y: y * 11, h: 9 })));
const T = '2026-12-23', get = o => o.rows.map(r => [r.date.slice(5), r.amount, r.note]), WANT = [['12-01', 248000, 'Gehalt'], ['12-02', -3840, 'REWE'], ['12-03', -78000, 'Hausverwaltung Schmidt'], ['12-05', -1099, 'Spotify'], ['12-10', -5000, 'Bargeld'], ['12-14', 5995, 'Zalando'], ['12-15', -1645, 'dm']];
const same = (o, want = WANT) => { a.ok(o); a.deepEqual(get(o), want); a.deepEqual([o.start, o.end, o.diff], [100000, 264411, 0]); };

const BANK = {
  Sparkasse: `
Sparkasse Musterstadt                                            Kontoauszug 12/2026
                                                                 Seite 1 von 2
Privatgirokonto 1234567, DE12 6005 0101 0001 2345 67
Datum       Erläuterung                                                          Betrag EUR

Kontostand am 30.11.2026, Auszug Nr. 11                                            1.000,00
01.12.2026  Lohn, Gehalt, Rente                                                    2.480,00
            Muster GmbH Gehalt Dezember 2026
02.12.2026  Kartenzahlung                                                            -38,40
            REWE MARKT GMBH//STUTTGART/DE 2026-12-01T18:22 Debitk.0 2029-12
03.12.2026  Dauerauftrag                                                            -780,00
            Hausverwaltung Schmidt Miete Whg 12
05.12.2026  Lastschrift                                                              -10,99
            PayPal Europe S.a.r.l. et Cie S.C.A 1044123456789/PP.1234.PP/. Spotify AB, Ihr Einkauf bei Spotify AB
10.12.2026  Bargeldauszahlung                                                        -50,00
            GA NR00012345 BLZ60050101 10.12/14.33UHR
14.12.2026  Gutschrift Überweisung                                                    59,95
            Zalando SE Erstattung 1234567890

Musterstadt AG, Vorstand Erika Beispiel                             Übertrag auf Seite 2
`, Sparkasse2: `
Datum       Erläuterung                                                          Betrag EUR
15.12.2026  Kartenzahlung                                                            -16,45
            DM-Drogerie Markt//Stuttgart/DE
Kontostand am 23.12.2026 um 20:02 Uhr                                              2.644,11
Hinweis zum Rechnungsabschluss: Einwendungen bitte innerhalb von 6 Wochen. Dispositionskredit 1.000,00 EUR, Zinssatz 10,25 %
`,
  Volksbank: `
Volksbank Musterstadt eG             Kontoauszug Nr. 12/2026   Blatt 1 von 1   erstellt am 23.12.2026
Bu-Tag  Wert    Vorgang
                                          alter Kontostand vom 30.11.2026              1.000,00 H
01.12.  01.12.  Lohn/Gehalt                                                            2.480,00 H
                Muster GmbH
                Gehalt 12/2026
02.12.  02.12.  Kartenzahlung girocard  PN:4144                                           38,40 S
                REWE Markt GmbH
                REWE SAGT DANKE. 45678//Stuttgart/DE
03.12.  03.12.  Dauerauftrag  PN:2010                                                    780,00 S
                Hausverwaltung Schmidt
                Miete IBAN: DE12345678901234567890 BIC: GENODEXX
05.12.  05.12.  Basislastschrift  PN:4120                                                 10,99 S
                PayPal Europe S.a.r.l. et Cie S.C.A
                1044/PP.1234.PP/. Spotify AB, Ihr Einkauf bei Spotify AB EREF: 1044123 PAYPAL
10.12.  10.12.  Auszahlung girocard  PN:4144                                              50,00 S
                Volksbank Geldautomat 12345
14.12.  14.12.  Überweisungsgutschr.  PN:801                                              59,95 H
                Zalando SE
15.12.  15.12.  Kartenzahlung girocard  PN:4144                                           16,45 S
                dm drogerie markt SAGT DANKE
                                          neuer Kontostand vom 23.12.2026              2.644,11 H
`,
  ING: `
ING-DiBa AG  60628 Frankfurt am Main                                    Datum      23.12.2026
Girokonto Nummer 5412345678                                             Auszugsnummer      12
Kontoauszug Dezember 2026                                               Alter Saldo   1.000,00 Euro
                                                                        Neuer Saldo   2.644,11 Euro
Buchung     Buchung / Verwendungszweck                                                 Betrag (EUR)
Valuta
01.12.2026  Gehalt/Rente Muster GmbH                                                       2.480,00
01.12.2026  Gehalt Dezember
02.12.2026  Lastschrift VISA REWE STUTTGART                                                  -38,40
02.12.2026  NR XXXX 1234 STUTTGART KAUFUMSATZ 01.12 182233
            ARN74830726336123456789012 Google Pay
03.12.2026  Dauerauftrag/Terminueberweisung Hausverwaltung Schmidt                          -780,00
03.12.2026  Miete Dezember
05.12.2026  Lastschrift PayPal Europe S.a.r.l. et Cie S.C.A                                  -10,99
05.12.2026  1044123/PP.1234.PP/. Spotify AB, Ihr Einkauf bei Spotify AB
            Mandat: 4PT2224R7
10.12.2026  Lastschrift BARGELDAUSZAHLUNG VISA CARD                                          -50,00
10.12.2026  NR 1234 STUTTGART
14.12.2026  Gutschrift Zalando SE                                                             59,95
14.12.2026  Erstattung
15.12.2026  Lastschrift VISA DM DROGERIE                                                     -16,45
15.12.2026  NR XXXX 1234
34GKKA5412345678_T
`,
  DKB: `
Kontoauszug 12/2026                       vom 01.12.2026 bis 23.12.2026
Datum       Erläuterung                                       Betrag Soll EUR   Betrag Haben EUR
            Kontostand am 30.11.2026, Auszug Nr. 11                                     1.000,00
01.12.2026  Lohn, Gehalt, Rente                                                         2.480,00
            Muster GmbH
02.12.2026  Kartenzahlung                                              38,40
            VISA Debit REWE Stuttgart
03.12.2026  Dauerauftrag                                              780,00
            Hausverwaltung Schmidt
            Miete
05.12.2026  Basislastschrift                                           10,99
            PayPal Europe S.a.r.l. et Cie S.C.A
            PP.1234.PP Spotify AB, Ihr Einkauf bei Spotify AB
10.12.2026  Kartenzahlung                                              50,00
            VISA Debit Geldautomat Sparkasse
14.12.2026  Zahlungseingang                                                                59,95
            Zalando SE
15.12.2026  Kartenzahlung                                              16,45
            DM Drogerie Markt
            Kontostand am 23.12.2026                                                    2.644,11
`,
  Commerzbank: `
Kontoauszug vom 23.12.2026    Auszug-Nr. 12
Angaben zu den Umsätzen                          Valuta     zu Ihren Lasten    zu Ihren Gunsten
Alter Kontostand vom 30.11.2026                                                        1.000,00
Buchungsdatum: 01.12.2026
Muster GmbH                                      01.12                                 2.480,00
Gehalt Dezember
End-to-End-Ref.: NOTPROVIDED
Buchungsdatum: 02.12.2026
REWE SAGT DANKE. 12345//Stuttgart/DE             02.12               38,40-
2026-12-01T18:22:33 KFN 1 VJ 2912
Kartenzahlung
Buchungsdatum: 03.12.2026
Hausverwaltung Schmidt                           03.12              780,00-
Miete
Dauerauftrag
Buchungsdatum: 05.12.2026
PayPal Europe S.a.r.l. et Cie S.C.A              05.12               10,99-
PP.1234.PP Spotify AB, Ihr Einkauf bei Spotify AB
Buchungsdatum: 10.12.2026
Commerzbank Geldautomat 00123                    10.12               50,00-
Auszahlung
Buchungsdatum: 14.12.2026
Zalando SE                                       14.12                                    59,95
Erstattung
Buchungsdatum: 15.12.2026
DM DROGERIEMARKT                                 15.12               16,45-
Kartenzahlung
Neuer Kontostand vom 23.12.2026                                                        2.644,11
`,
  comdirect: `
Finanzreport Nr. 12 per 23.12.2026
Buchungstag  Valuta      Vorgang                   Auftraggeber/Empfänger  Buchungstext       Ausgang     Eingang
Alter Saldo  30.11.2026                                                                                +1.000,00 EUR
01.12.2026   01.12.2026  Übertrag/Überweisung      Muster GmbH  Gehalt Dezember                        +2.480,00
02.12.2026   02.12.2026  Kartenverfügung           REWE Stuttgart                              -38,40
03.12.2026   03.12.2026  Übertrag/Überweisung      Hausverwaltung Schmidt  Miete              -780,00
05.12.2026   05.12.2026  Lastschrift/Belastung     PayPal Europe  Spotify AB, Ihr Einkauf bei Spotify AB  -10,99
10.12.2026   10.12.2026  Auszahlung GAA            Geldautomat Stuttgart                       -50,00
14.12.2026   14.12.2026  Übertrag/Überweisung      Zalando SE                                             +59,95
15.12.2026   15.12.2026  Kartenverfügung           dm Drogerie                                 -16,45
Neuer Saldo  23.12.2026                                                                                +2.644,11 EUR
`,
  N26: `
Kontoauszug Nr. 12/2026                                           01.12.2026 bis 23.12.2026
Beschreibung                               Verbuchungsdatum                    Betrag
Muster GmbH                                01.12.2026                     +2.480,00€
Gutschriften
IBAN: DE12345678901234567890 • BIC: SOLADEST600
Gehalt Dezember
Wertstellung 01.12.2026
REWE                                       02.12.2026                        -38,40€
Mastercard • Lebensmittel
Wertstellung 02.12.2026
Hausverwaltung Schmidt                     03.12.2026                       -780,00€
Daueraufträge
Miete
PayPal Europe S.a.r.l. et Cie S.C.A        05.12.2026                        -10,99€
Lastschriften
PP.1234 Spotify AB, Ihr Einkauf bei Spotify AB
Sparkasse Geldautomat                      10.12.2026                        -50,00€
Mastercard • Bargeld
Zalando SE                                 14.12.2026                        +59,95€
Gutschriften
dm-drogerie markt                          15.12.2026                        -16,45€
Mastercard • Drogerie
Zusammenfassung
Dein alter Kontostand                                                    +1.000,00€
Dein neuer Kontostand                                                    +2.644,11€
`,
  DeutscheBank: `
Kontoauszug vom 01.12.2026 bis 23.12.2026
Auszug  Seite  von  IBAN                                         Alter Saldo per 30.11.2026
12      1      1    DE12 3456 7890 1234 5678 90            EUR                 + 1.000,00
Buchung  Valuta  Vorgang                                             Soll            Haben
01.12.   01.12.  SEPA Überweisung von                                           + 2.480,00
2026     2026    Muster GmbH
                 Verwendungszweck/ Kundenreferenz Gehalt Dezember
02.12.   02.12.  Kartenzahlung                                    - 38,40
2026     2026    REWE//Stuttgart/DE 01-12-2026T18:22:33
03.12.   03.12.  SEPA Dauerauftrag an                            - 780,00
2026     2026    Hausverwaltung Schmidt
05.12.   05.12.  SEPA Lastschrifteinzug von                       - 10,99
2026     2026    PayPal Europe S.a.r.l. et Cie S.C.A
                 PP.1234.PP Spotify AB, Ihr Einkauf bei Spotify AB
10.12.   10.12.  Bargeldauszahlung GAA                            - 50,00
2026     2026    Deutsche Bank Geldautomat
14.12.   14.12.  SEPA Überweisung von                                              + 59,95
2026     2026    Zalando SE
15.12.   15.12.  Kartenzahlung                                    - 16,45
2026     2026    DM DROGERIE MARKT//Stuttgart/DE
Neuer Saldo                                              EUR                  + 2.644,11
`,
  TradeRepublic: `
KONTOÜBERSICHT
PRODUKT                       ANFANGSSALDO    ZAHLUNGSEINGANG    ZAHLUNGSAUSGANG    ENDSALDO
Cashkonto                       1.000,00 €         2.539,95 €           895,84 €    2.644,11 €
DATUM     TYP                BESCHREIBUNG                 ZAHLUNGSEINGANG  ZAHLUNGSAUSGANG       SALDO
01 Dez.
          Überweisung        Gehalt von Muster GmbH            2.480,00 €                   3.480,00 €
2026
02 Dez.
          Kartentransaktion  REWE                                                  38,40 €  3.441,60 €
2026
03 Dez.
          Überweisung        Hausverwaltung Schmidt                               780,00 €  2.661,60 €
2026
05 Dez.
          Kartentransaktion  PayPal *Spotify                                       10,99 €  2.650,61 €
2026
10 Dez.
          Kartentransaktion  Geldautomat Stuttgart                                 50,00 €  2.600,61 €
2026
14 Dez.
          Überweisung        Zalando SE                           59,95 €                   2.660,56 €
2026
15 Dez.
          Kartentransaktion  dm-drogerie markt                                     16,45 €  2.644,11 €
2026
`,
  OhneZeichen: `
Kontoauszug vom 01.12.2026 bis 23.12.2026
Datum       Buchungstext                            Betrag       Kontostand
Anfangssaldo                                                       1.000,00
01.12.2026  Gehalt Muster GmbH                    2.480,00         3.480,00
02.12.2026  REWE                                     38,40         3.441,60
03.12.2026  Hausverwaltung Schmidt                  780,00         2.661,60
05.12.2026  Spotify                                  10,99         2.650,61
10.12.2026  Geldautomat                              50,00         2.600,61
14.12.2026  Zalando                                  59,95         2.660,56
15.12.2026  dm                                       16,45         2.644,11
`
};
test('Kontoauszug als PDF: zehn Aufbauten, immer dieselben Buchungen', async t => {
  for (const [n, s] of Object.entries(BANK)) if (n !== 'Sparkasse2') await t.test(n, () => same(L.readStatement(n === 'Sparkasse' ? [page(s), page(BANK.Sparkasse2)] : [page(s)], T)));
});

const CSV = {
  'Sparkasse CAMT': `"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Glaeubiger ID";"Mandatsreferenz";"Kundenreferenz (End-to-End)";"Sammlerreferenz";"Lastschrift Ursprungsbetrag";"Auslagenersatz Ruecklastschrift";"Beguenstigter/Zahlungspflichtiger";"Kontonummer/IBAN";"BIC (SWIFT-Code)";"Betrag";"Waehrung";"Info"
"DE12600501010001234567";"15.12.26";"15.12.26";"KARTENZAHLUNG";"2026-12-14T18:22 Debitk.0 2029-12";"";"";"";"";"";"";"DM-DROGERIE MARKT//STUTTGART/DE";"DE1";"X";"-16,45";"EUR";"Umsatz gebucht"
"DE12600501010001234567";"14.12.26";"14.12.26";"GUTSCHR. UEBERWEISUNG";"Erstattung 123";"";"";"";"";"";"";"Zalando SE";"DE1";"X";"59,95";"EUR";"Umsatz gebucht"
"DE12600501010001234567";"10.12.26";"10.12.26";"BARGELDAUSZAHLUNG";"10.12/14.33UHR";"";"";"";"";"";"";"GA NR00012345";"DE1";"X";"-50,00";"EUR";"Umsatz gebucht"
"DE12600501010001234567";"05.12.26";"05.12.26";"FOLGELASTSCHRIFT";"PP.1234.PP/. Spotify AB, Ihr Einkauf bei Spotify AB";"";"";"";"";"";"";"PayPal Europe S.a.r.l. et Cie S.C.A";"DE1";"X";"-10,99";"EUR";"Umsatz gebucht"
"DE12600501010001234567";"03.12.26";"03.12.26";"DAUERAUFTRAG";"Miete";"";"";"";"";"";"";"Hausverwaltung Schmidt";"DE1";"X";"-780,00";"EUR";"Umsatz gebucht"
"DE12600501010001234567";"02.12.26";"02.12.26";"KARTENZAHLUNG";"";"";"";"";"";"";"";"REWE MARKT GMBH";"DE1";"X";"-38,40";"EUR";"Umsatz gebucht"
"DE12600501010001234567";"01.12.26";"01.12.26";"LOHN  GEHALT";"Dezember";"";"";"";"";"";"";"Muster GmbH";"DE1";"X";"2.480,00";"EUR";"Umsatz gebucht"
"DE12600501010001234567";"23.12.26";"23.12.26";"KARTENZAHLUNG";"";"";"";"";"";"";"";"Kiosk";"DE1";"X";"-3,00";"EUR";"Umsatz vorgemerkt"`,
  DKB: `"Girokonto";"DE12120300001234567890"
""
"Kontostand vom 23.12.2026:";"2.644,11 €"
""
"Buchungsdatum";"Wertstellung";"Status";"Zahlungspflichtige*r";"Zahlungsempfänger*in";"Verwendungszweck";"Umsatztyp";"IBAN";"Betrag (€)";"Gläubiger-ID";"Mandatsreferenz";"Kundenreferenz"
"01.12.26";"01.12.26";"Gebucht";"Muster GmbH";"Erika Beispiel";"Gehalt Dezember";"Eingang";"DE1";"2.480";"";"";""
"02.12.26";"02.12.26";"Gebucht";"ISSUER";"REWE.Markt.GmbH/Stuttgart";"VISA Debitkartenumsatz";"Ausgang";"DE1";"-38,4";"";"";""
"03.12.26";"03.12.26";"Gebucht";"Erika Beispiel";"Hausverwaltung Schmidt";"Miete";"Ausgang";"DE1";"-780";"";"";""
"05.12.26";"05.12.26";"Gebucht";"Erika Beispiel";"PayPal Europe S.a.r.l. et Cie S.C.A";"1044/PP.1234.PP/. Spotify AB, Ihr Einkauf bei Spotify AB";"Ausgang";"DE1";"-10,99";"";"";""
"10.12.26";"10.12.26";"Gebucht";"ISSUER";"Geldautomat Sparkasse";"VISA Debitkartenumsatz";"Ausgang";"DE1";"-50";"";"";""
"14.12.26";"14.12.26";"Gebucht";"Zalando SE";"Erika Beispiel";"Erstattung";"Eingang";"DE1";"59,95";"";"";""
"15.12.26";"15.12.26";"Gebucht";"ISSUER";"DM.DROGERIE.MARKT/Stuttgart";"VISA Debitkartenumsatz";"Ausgang";"DE1";"-16,45";"";"";""
"23.12.26";"23.12.26";"Vorgemerkt";"ISSUER";"KIOSK";"VISA Debitkartenumsatz";"Ausgang";"DE1";"-3";"";"";""`,
  ING: `Umsatzanzeige;Datei erstellt am: 23.12.2026 20:11

IBAN;DE12 5001 0517 5412 3456 78
Kontoname;Girokonto
Bank;ING
Kunde;Erika Beispiel
Zeitraum;01.12.2026 - 23.12.2026
Saldo;2.644,11;EUR

Sortierung;Datum absteigend

In der CSV-Datei finden Sie alle bereits gebuchten Umsätze.

Buchung;Wertstellungsdatum;Auftraggeber/Empfänger;Buchungstext;Verwendungszweck;Saldo;Währung;Betrag;Währung
15.12.2026;15.12.2026;VISA DM DROGERIE;Lastschrift;NR XXXX 1234 STUTTGART;2.644,11;EUR;-16,45;EUR
14.12.2026;14.12.2026;Zalando SE;Gutschrift;Erstattung;2.660,56;EUR;59,95;EUR
10.12.2026;10.12.2026;BARGELDAUSZAHLUNG VISA CARD;Lastschrift;NR 1234;2.600,61;EUR;-50,00;EUR
05.12.2026;05.12.2026;PayPal Europe S.a.r.l. et Cie S.C.A;Lastschrift;PP.1234 Spotify AB, Ihr Einkauf bei Spotify AB;2.650,61;EUR;-10,99;EUR
03.12.2026;03.12.2026;Hausverwaltung Schmidt;Dauerauftrag/Terminueberweisung;Miete;2.661,60;EUR;-780,00;EUR
02.12.2026;02.12.2026;VISA REWE STUTTGART;Lastschrift;NR XXXX 1234;3.441,60;EUR;-38,40;EUR
01.12.2026;01.12.2026;Muster GmbH;Gehalt/Rente;Gehalt Dezember;3.480,00;EUR;2.480,00;EUR`,
  comdirect: `;
"Umsätze Girokonto";"Zeitraum: 30 Tage";
"Neuer Kontostand";"2.644,11 EUR";

"Buchungstag";"Wertstellung (Valuta)";"Vorgang";"Buchungstext";"Umsatz in EUR";
"offen";"--";"Kartenverfügung";"Buchungstext: Kiosk";"-3,00";
"15.12.2026";"15.12.2026";"Kartenverfügung";" Buchungstext: DM DROGERIE//STUTTGART/DE 2026-12-14 Ref. ABC";"-16,45";
"14.12.2026";"14.12.2026";"Übertrag / Überweisung";"Auftraggeber: Zalando SE Buchungstext: Erstattung";"59,95";
"10.12.2026";"10.12.2026";"Auszahlung GAA";" Buchungstext: Geldautomat Stuttgart";"-50,00";
"05.12.2026";"05.12.2026";"Lastschrift / Belastung";"Auftraggeber: PayPal Europe S.a.r.l. Buchungstext: Spotify AB, Ihr Einkauf bei Spotify AB";"-10,99";
"03.12.2026";"03.12.2026";"Übertrag / Überweisung";"Empfänger: Hausverwaltung Schmidt Kto/IBAN: DE12 BLZ/BIC: X Buchungstext: Miete";"-780,00";
"02.12.2026";"02.12.2026";"Kartenverfügung";" Buchungstext: REWE Markt//STUTTGART/DE";"-38,40";
"01.12.2026";"01.12.2026";"Übertrag / Überweisung";"Auftraggeber: Muster GmbH Buchungstext: Gehalt Dezember";"2.480,00";`,
  'Volksbank alt': `Umsatzanzeige

"Buchungstag";"Valuta";"Auftraggeber/Zahlungsempfänger";"Empfänger/Zahlungspflichtiger";"Konto-Nr.";"IBAN";"BLZ";"BIC";"Vorgang/Verwendungszweck";"Kundenreferenz";"Währung";"Umsatz";" "
"01.12.2026";"01.12.2026";"Erika Beispiel";"Muster GmbH";"";"";"";"";"Lohn/Gehalt Dezember";"";"EUR";"2.480,00";"H"
"02.12.2026";"02.12.2026";"Erika Beispiel";"REWE Markt GmbH";"";"";"";"";"Kartenzahlung";"";"EUR";"38,40";"S"
"03.12.2026";"03.12.2026";"Erika Beispiel";"Hausverwaltung Schmidt";"";"";"";"";"Miete";"";"EUR";"780,00";"S"
"05.12.2026";"05.12.2026";"Erika Beispiel";"PayPal Europe";"";"";"";"";"Spotify AB, Ihr Einkauf bei Spotify AB";"";"EUR";"10,99";"S"
"10.12.2026";"10.12.2026";"Erika Beispiel";"";"";"";"";"";"Auszahlung Geldautomat";"";"EUR";"50,00";"S"
"14.12.2026";"14.12.2026";"Erika Beispiel";"Zalando SE";"";"";"";"";"Erstattung";"";"EUR";"59,95";"H"
"15.12.2026";"15.12.2026";"Erika Beispiel";"dm drogerie markt";"";"";"";"";"Kartenzahlung";"";"EUR";"16,45";"S"`,
  Volksbank: `Bezeichnung Auftragskonto;IBAN Auftragskonto;BIC Auftragskonto;Bankname Auftragskonto;Buchungstag;Valutadatum;Name Zahlungsbeteiligter;IBAN Zahlungsbeteiligter;BIC (SWIFT-Code) Zahlungsbeteiligter;Buchungstext;Verwendungszweck;Betrag;Waehrung;Saldo nach Buchung;Bemerkung;Kategorie;Steuerrelevant;Glaeubiger ID;Mandatsreferenz
Giro;DE1;X;VB;15.12.2026;15.12.2026;dm drogerie markt;;;Kartenzahlung;;-16,45;EUR;2644,11;;;;;
Giro;DE1;X;VB;14.12.2026;14.12.2026;Zalando SE;;;Gutschrift;Erstattung;59,95;EUR;2660,56;;;;;
Giro;DE1;X;VB;10.12.2026;10.12.2026;Geldautomat 123;;;Auszahlung;;-50,00;EUR;2600,61;;;;;
Giro;DE1;X;VB;05.12.2026;05.12.2026;PayPal Europe;;;Basislastschrift;Ihr Einkauf bei Spotify AB;-10,99;EUR;2650,61;;;;;
Giro;DE1;X;VB;03.12.2026;03.12.2026;Hausverwaltung Schmidt;;;Dauerauftrag;Miete;-780,00;EUR;2661,60;;;;;
Giro;DE1;X;VB;02.12.2026;02.12.2026;REWE Markt GmbH;;;Kartenzahlung;;-38,40;EUR;3441,60;;;;;
Giro;DE1;X;VB;01.12.2026;01.12.2026;Muster GmbH;;;Lohn/Gehalt;Dezember;2480,00;EUR;3480,00;;;;;`,
  N26: `"Booking Date","Value Date","Partner Name","Partner Iban",Type,"Payment Reference","Account Name","Amount (EUR)","Original Amount","Original Currency","Exchange Rate"
2026-12-01,2026-12-01,"Muster GmbH",DE1,"Credit Transfer","Gehalt Dezember",Hauptkonto,2480.0,,,
2026-12-02,2026-12-02,"REWE Markt",,Presentment,,Hauptkonto,-38.4,38.4,EUR,1.0
2026-12-03,2026-12-03,"Hausverwaltung Schmidt",DE1,"Debit Transfer",Miete,Hauptkonto,-780.0,,,
2026-12-05,2026-12-05,"PAYPAL *SPOTIFY",,Presentment,,Hauptkonto,-10.99,10.99,EUR,1.0
2026-12-10,2026-12-10,"Geldautomat Sparkasse",,Presentment,,Hauptkonto,-50.0,50.0,EUR,1.0
2026-12-14,2026-12-14,"Zalando SE",DE1,"Credit Transfer",Erstattung,Hauptkonto,59.95,,,
2026-12-15,2026-12-15,"DM DROGERIE",,Presentment,,Hauptkonto,-16.45,16.45,EUR,1.0`,
  'Deutsche Bank': `Umsätze Girokonto;;;Kundennummer: 123 4567
01.12.2026 - 23.12.2026
Letzter Kontostand;;;;1.000,00;EUR
Buchungstag;Wert;Umsatzart;Begünstigter / Auftraggeber;Verwendungszweck;IBAN;BIC;Kundenreferenz;Mandatsreferenz;Gläubiger ID;Fremde Gebühren;Betrag;Abweichender Empfänger;Anzahl der Aufträge;Anzahl der Schecks;Soll;Haben;Währung
01.12.2026;1.12.2026;"SEPA-Gehaltszahlung";Muster GmbH;Gehalt Dezember;;;;;;;2.480,00;;;;;2.480,00;EUR
02.12.2026;2.12.2026;"Kartenzahlung";REWE//Stuttgart/DE;;;;;;;;-38,40;;;;-38,40;;EUR
03.12.2026;3.12.2026;"SEPA-Dauerauftrag";Hausverwaltung Schmidt;Miete;;;;;;;-780,00;;;;-780,00;;EUR
05.12.2026;5.12.2026;"SEPA-Lastschrift";PayPal Europe;Ihr Einkauf bei Spotify AB;;;;;;;-10,99;;;;-10,99;;EUR
10.12.2026;10.12.2026;"Bargeldauszahlung";Geldautomat;;;;;;;;-50,00;;;;-50,00;;EUR
14.12.2026;14.12.2026;"SEPA-Überweisung";Zalando SE;Erstattung;;;;;;;59,95;;;;;59,95;EUR
15.12.2026;15.12.2026;"Kartenzahlung";DM DROGERIE;;;;;;;;-16,45;;;;-16,45;;EUR
Kontostand;23.12.2026;;;2.644,11;EUR`,
  Revolut: `Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
TOPUP,Current,2026-12-01 08:00:00,2026-12-01 08:00:01,Gehalt Muster GmbH,2480.00,0.00,EUR,COMPLETED,3480.00
CARD_PAYMENT,Current,2026-12-02 08:00:00,2026-12-02 09:00:01,REWE,-38.40,0.00,EUR,COMPLETED,3441.60
TRANSFER,Current,2026-12-03 08:00:00,2026-12-03 08:00:01,Hausverwaltung Schmidt,-780.00,0.00,EUR,COMPLETED,2661.60
CARD_PAYMENT,Current,2026-12-05 08:00:00,2026-12-05 08:00:01,Spotify,-10.99,0.00,EUR,COMPLETED,2650.61
ATM,Current,2026-12-10 08:00:00,2026-12-10 08:00:01,ATM Stuttgart,-49.00,1.00,EUR,COMPLETED,2600.61
CARD_REFUND,Current,2026-12-14 08:00:00,2026-12-14 08:00:01,Zalando,59.95,0.00,EUR,COMPLETED,2660.56
CARD_PAYMENT,Current,2026-12-15 08:00:00,2026-12-15 08:00:01,dm,-16.45,0.00,EUR,COMPLETED,2644.11
CARD_PAYMENT,Current,2026-12-16 08:00:00,,Kiosk,-3.00,0.00,EUR,REVERTED,`
};
test('Kontoauszug als CSV: neun Formate', async t => {
  for (const [n, s] of Object.entries(CSV)) await t.test(n, () => { const o = L.readCsv(s, T); a.ok(o); a.deepEqual(get(o).sort((x, y) => x[0] < y[0] ? -1 : 1), WANT); if (!/CAMT|alt|N26/.test(n)) a.equal(o.end, 264411); });
});
test('CSV: Zeichensatz, Anführungszeichen, eigene Tabelle der App, Unsinn', () => {
  a.equal(L.decode(Uint8Array.from([66, 0xFC, 99, 104, 101, 114]).buffer), 'Bücher'); a.equal(L.decode(new TextEncoder().encode('Bücher').buffer), 'Bücher');
  a.deepEqual(L.cells('a;"b ""x"" ;c"\r\n1;2'), [['a', 'b "x" ;c'], ['1', '2']]);
  a.deepEqual(['1.234,56', '-1,234.56', '12,5', '1234', '12,50-', '7,00 S', '−3,20 €', 'x', '1.000'].map(L.num), [123456, -123456, 1250, 123400, -1250, -700, -320, null, 100000]);
  a.deepEqual(get(L.readCsv('Datum;Betrag;Text;Kategorie\n02.12.2026;-12,50;"Bäcker";"Lebensmittel"', T)), [['12-02', -1250, 'Bäcker']]);
  a.equal(L.readCsv('Name;Ort\nA;B', T), null); a.equal(L.readStatement([page('Hallo\nkein Auszug')], T), null);
});
test('Beträge und Daten in einer Zeile', () => {
  const l = s => L.toLines(page(s))[0], m = s => L.moneys(l(s)).map(x => [x.v, x.sg]), d = s => L.dates(l(s)).map(x => [x.d, x.m, x.y]);
  a.deepEqual(m('02.12.2026  1.234,56 -  12,00 S  3,10 +'), [[123456, -1], [1200, -1], [310, 1]]); a.deepEqual(m('€12,50  -€3,00  - 7,00  8,00€'), [[1250, 0], [300, -1], [700, -1], [800, 0]]); a.deepEqual(m('1,5  12,345  Nr. 12,50.2026'), []);
  a.deepEqual(d('02.12. 03.12.2026  4. Dez. 2026  2026-12-05  06/12/2026  45.12.'), [[2, 12, null], [3, 12, 2026], [4, 12, 2026], [5, 12, 2026], [6, 12, 2026]]);
  a.equal(L.near({ d: 30, m: 12, y: null }, '2026-01-05'), '2025-12-30');
});

/* ---- Abgleich ---- */
const st = x => Object.assign(C.freshState(), x), tx = (id, date, amount, note, cat, x = {}) => ({ id, date, amount, note, cat, c: 1, ...x }), row = (date, amount, note, raw = '') => ({ date, amount, note, raw });
test('Abgleich: schon da, anderer Betrag, geplant, neu', () => {
  const s = st({ rules: { kiosk: 'essen' }, rec: [{ id: 'm', name: 'Miete', amount: -78000, cat: 'wohnen', freq: 'm1', day: 3, next: '2027-01-03' }, { id: 'n', name: 'Netflix', amount: -1399, cat: 'abos', freq: 'm1', day: 27, next: '2026-12-27' }],
    tx: [tx('a', '2026-12-02', -3840, 'Einkauf', 'lebensmittel'), tx('b', '2026-12-03', -78000, 'Miete', 'wohnen', { rid: 'm', auto: true }), tx('c', '2026-12-05', -250, 'Bäcker', 'lebensmittel'), tx('d', '2026-12-10', -6200, 'Strom', 'wohnen', { rid: 'x', auto: true })] });
  const r = L.matchRows(s, [row('2026-12-04', -3840, 'REWE'), row('2026-12-01', -78000, 'Hausverwaltung'), row('2026-12-05', -250, 'Bäcker'), row('2026-12-05', -250, 'Bäcker'), row('2026-12-11', -6500, 'Stadtwerke', 'Strom Abschlag'), row('2026-12-22', -1399, 'Netflix'), row('2026-12-12', -700, 'Kiosk'), row('2026-12-13', -999, 'Xyz Gbr'), row('2026-12-14', 5995, 'Zalando'), row('2026-12-15', 2000, 'Erika Beispiel')], T);
  a.deepEqual(r.map(x => [x.st, x.cat, x.on]), [['da', 'lebensmittel', false], ['da', 'wohnen', false], ['da', 'lebensmittel', false], ['neu', 'lebensmittel', true], ['anders', 'wohnen', true], ['plan', 'abos', true], ['neu', 'essen', true], ['neu', null, true], ['neu', 'shopping', true], ['neu', 'einnahme', true]]);
});
test('Übernehmen: nichts doppelt, Kontostand vom Auszug, Kurz-Check ist erledigt', () => {
  const s = st({ check: { done: '2026-12-10', since: '2026-12-01' }, rec: [{ id: 'n', name: 'Netflix', amount: -1399, cat: 'abos', freq: 'm1', day: 16, next: '2026-12-16' }] }), o = L.readStatement([page(BANK.ING)], T), n = L.applyRows(s, o, L.matchRows(s, o.rows, T));
  a.equal(n, 7); a.equal(s.tx.length, 7); a.equal(C.balanceNow(s, T), 264411); a.equal(s.check.done, '2026-12-15');
  const again = L.matchRows(s, L.readStatement([page(BANK.DKB)], T).rows, T); a.ok(again.every(r => r.st === 'da' && !r.on)); C.checkBackup(JSON.parse(JSON.stringify(s)));
  /* Eine vorgezogene Vertragszahlung wird nicht noch einmal gebucht. */
  L.applyRows(s, { end: null, to: '2026-12-15' }, L.matchRows(s, [row('2026-12-15', -1499, 'Netflix')], T)); C.postDue(s, T); a.equal(s.tx.filter(t => t.note === 'Netflix').length, 1);
});

test('Lesefehler von Fotos: Beträge, Daten, schiefe Zeilen', () => {
  const w = (...l) => { let x = 0; return l.map(t => { const o = { s: t, x, x2: x + t.length * 6, y: 0, h: 9 }; x = o.x2 + 4; return o; }); }, f = (...l) => L.ocrFix(w(...l)).map(i => i.s);
  a.deepEqual(f('1.2OO,5O', '02.12,', '1.234.56', '38,40'), ['1.200,50', '02.12.', '1.234,56', '38,40']);
  a.deepEqual(f('10,00', 'S', '20,00', 'H', '38,40', '5', '16,455'), ['10,00', 'S', '20,00', 'H', '38,40', 'S', '16,45S']); a.deepEqual(f('38,40', '5'), ['38,40', '5']);
  /* Drei Grad schief und nach unten hin stärker, wie bei einem Foto von der Seite. */
  const p = page(BANK.Volksbank), k = y => .03 + y * .0001, tilt = p.map(i => ({ ...i, y: i.y + k(i.y) * i.x })), rows = [...new Set(p.map(i => i.y))].map(y => ({ y, k: k(y), w: 300 }));
  a.equal(L.readStatement([tilt], T)?.diff === 0, false); same(L.readStatement([L.straighten(tilt, L.tiltOf(rows))], T));
});
test('Laufender Kontostand entscheidet über Plus und Minus', () => {
  const z = l => L.readStatement([page('Kontoauszug\nDatum       Text              Betrag EUR    Saldo EUR\n' + l.join('\n'))], T).rows.map(r => r.amount);
  a.deepEqual(z(['01.12.2026  Müller            10,00         110,00', '02.12.2026  Schulz            10,00         100,00', '03.12.2026  Meier             10,00         90,00']).slice(1), [-1000, -1000]);
  a.deepEqual(z(['03.12.2026  Meier             10,00         90,00', '02.12.2026  Schulz            10,00         100,00', '01.12.2026  Müller            10,00         110,00']).slice(0, 2), [-1000, -1000]);
});

test('Von Hand gerundet wird berichtigt, die Schätzung vom ersten Start fällt weg', () => {
  const s = st({ tx: [tx('g', '2026-12-15', -1500, 'dm', 'gesund'), tx('v', '2026-12-20', -30000, L.START, 'sonst'), tx('m', '2026-12-10', -4000, 'dm', 'gesund')] }), o = L.readStatement([page(BANK.DKB)], T), r = L.matchRows(s, o.rows, T), dm = r.find(x => x.note === 'dm');
  a.deepEqual([dm.st, dm.tx], ['anders', 'g']); a.equal(L.guessOf(s, o).id, 'v'); a.equal(L.guessOf(s, { ...o, from: '2026-12-10' }), null);
  L.applyRows(s, o, r, 5, 'v'); a.equal(s.tx.find(t => t.id === 'g').amount, -1645); a.ok(!s.tx.some(t => t.id === 'v')); a.equal(s.tx.find(t => t.id === 'm').amount, -4000);
});
