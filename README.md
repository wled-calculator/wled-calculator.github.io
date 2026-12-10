# wled-calculator.github.io

WLED Power Calculator: Leistung, Kabelquerschnitt, Sicherung und Einspeisungen für adressierbare LED-Streifen. Neubau auf Basis von `wled-tools-template` (Vite + React 19 + TypeScript strict, Bootstrap 5.3, i18next). Live (Altstand): https://wled-calculator.github.io

## Aufbau

| Pfad                                  | Inhalt                                                                                                                                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data/leds.json`                      | LED-Typen, ein Objekt je Typ (Spannung, Leistung je 150 LEDs, Dichten mit Einspeisestrom, Bauform, Gruppe, Aussehen `look`). **Neue Typen hier eintragen**; `npm test` prüft das Schema (`src/core/schema.ts`) |
| `data/tables.json`                    | Sicherungen, Leitungen EU/US, Temperaturfaktoren, Spannungseinbrüche, Farben, Helligkeit (aus dem alten `dataset.json`)                                                                                        |
| `data/products.json`                  | Shop-Hinweise unter dem Ergebnis mit Bedingungen (`when`), höchstens 2 gleichzeitig; `enabled: false` blendet einen aus                                                                                        |
| `content/examples.*.md`               | Beispielseiten; `::calc <Link-Parameter>` rechnet ein Beispiel live, `![Alt](exampleN_M)` zeigt `public/examples/exampleN_M.webp`                                                                              |
| `src/core/`                           | Rechenkern `calc.ts` (Port von `CalcResults()`), Daten, Schemas, Produktregeln, ohne UI                                                                                                                        |
| `src/app/`                            | Rechner: geführte Schritte, Ergebnis, Systemskizze (SVG), Zustand und Link (`state.ts`, `url.ts`)                                                                                                              |
| `src/examples/`                       | Beispielseiten `examples_de.html` / `examples_en.html` (alte URLs)                                                                                                                                             |
| `src/app/components/StripDrawing.tsx` | Zeichnung der Streifen und COB aus `look` in `data/leds.json` (Platine, Pads, LED-Gehäuse, IC, Schnittstellen); Typ-Karte und 10 cm im Maßstab im Mengenschritt. Neue Typen brauchen nur Daten                 |
| `tests/fixtures/legacy/`              | unveränderte Kopie der alten Seite (`SHA256SUMS`), Grundlage des Paritätstests                                                                                                                                 |

## Parität

`tests/unit/parity.test.ts` führt das alte `CalcResults()` in jsdom aus und vergleicht Tausende Eingaben mit dem neuen Kern. Bewusste Abweichungen stehen in `docs/calculator-abweichungen.md` im Arbeitsbereich und brauchen die Freigabe des Inhabers.

## Link-Parameter

`led` (Id), `m` (Länge in m) oder `n` (Anzahl LEDs), `d` (LEDs/m), `c` (`r|g|b|rgb|w|rgbw`), `br` (`50`), `w` (Zuleitung in cm), `std` (`eu|us`), `vd` (max. Spannungseinbruch in V, sonst empfohlen), `t` (°C), `lay` (`surface|conduit|wall`), `ne=1` (keine End-Einspeisung), `inj` (Längen der Einspeisungen in cm, mit Punkt getrennt), `lang`. Alte Links `?lang=deutsch|english` funktionieren weiter.

## Befehle

Wie in allen WLED-Werkzeugen (siehe `wled-tools-template`): `npm run dev`, `check`, `test`, `build`, `e2e`, `e2e:base`, `e2e:update`, `lhci`, `lhci:mobile`, `sync-shared -- ../wled-tools-template`.
