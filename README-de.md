<div align="center">

# dsh-expense-pack

**Lokales Plugin für Rechnungs-Deduplizierung, Belegabgleich & A4-Druckausschießung für DSH 0.4.x**

DSH 0.4.x · v0.1.3 · Plugin Local-Only · Konfigurationsfrei

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · **Deutsch** · [Русский](README-ru.md)

</div>

`dsh-expense-pack` (Cordis ID: `perrylink-expense-pack`) bereitet Spesenabrechnungen zu 100 % offline vor. Es erkennt PDF/OFD-Rechnungen und Zahlungsbelege per Magic Bytes, dedupliziert anhand von SHA-256 sowie Rechnungscode/-nummer, gleicht Beträge exakt in `BigInt`-Cent ab und erstellt A4-2-up/4-up-PDFs sowie Excel-fertige UTF-8-BOM-Tabellen.

## Kernfunktionen

- **Magic-Bytes-Scan & Metadatenextraktion**: Erkennt PDF/OFD-Rechnungen und Belege im lokalen Ordner; reine Bild-PDFs werden für lokales OCR via `dsh-ingest` markiert.
- **Doppelte Deduplizierung & Risikohinweise**: Dedupliziert nach SHA-256 und Rechnungscode/-nummer und kennzeichnet Gutschriften sowie fortlaufende Nummernrisiken.
- **Ganzzahl-Cent-Belegabgleich**: Ordnet Rechnungen und Zahlungsbelege per `BigInt`-Cent und Datumsfenster zu und listet offene Posten auf.
- **A4-Druckausschießung & Excel-Tabelle**: Erzeugt kombinierte A4-2-up-/4-up-PDFs und UTF-8-BOM-Abrechnungslisten per atomarem `.tmp → rename` ohne Änderung der Originale.

## Werkzeuge

| Werkzeug | Risikostufe | Beschreibung |
| --- | --- | --- |
| `expense_scan_folder` | R0 (Lokal lesend) | Scannt den lokalen Ordner per Magic Bytes, erkennt PDF/OFD-Rechnungen und Belege und extrahiert Metadaten. |
| `expense_dedup_invoices` | R0 (Lokal lesend) | Dedupliziert per SHA-256 und Rechnungscode/-nummer und markiert Gutschriften sowie Nummernrisiken. |
| `expense_match_slips` | R0 (Lokal lesend) | Gleicht Rechnungen und Belege in `BigInt`-Ganzzahl-Cent und Datumsfenstern ab und listet Abweichungen. |
| `expense_merge_a4_pdf` | R1 (Lokal schreibend) | Erstellt A4-2-up-/4-up-Drucklayouts und zusammengeführte PDFs. |
| `expense_fill_sheet` | R1 (Lokal schreibend) | Erzeugt Excel-fertige UTF-8-BOM-Spesenabrechnungstabellen. |

## Installation

Voraussetzungen: DSH `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` (keine nativen Abhängigkeiten).

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## Konfiguration

Dieses Plugin ist konfigurationsfrei und sofort einsatzbereit—ohne Parameter oder API-Schlüssel im DSH-Plugin-Panel. Ordnerpfade und Ausgabeoptionen werden beim Werkzeugaufruf übergeben.

## Sicherheit und Datenschutz

- **Ausführungsisolation**: `Plugin Local-Only`. Läuft zu 100 % offline ohne Uploads oder Steuerbehörden-APIs; atomares `.tmp → rename` lässt Originaldateien unberührt.
- **Datengrenze**: `Egress: Unknown (Host-Managed)`. Ob an den Chat zurückgegebene Zusammenfassungen Ihr Gerät verlassen, hängt vom konfigurierten Modell-Endpunkt im DSH-Host ab.
- **Hinweis zu Bild-PDFs**: Gescannte reine Bild-PDFs werden automatisch markiert, damit vor dem Abgleich lokales OCR über `dsh-ingest` erfolgen kann.

## Dokumentation und Lizenz

- Marktübersicht (Chinesisch): [docs/MARKET-zh.md](docs/MARKET-zh.md)
- Marktübersicht (Englisch): [docs/MARKET-en.md](docs/MARKET-en.md)
- Screenshot-Storyboard: [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- Lizenz: siehe [LICENSE](LICENSE)
