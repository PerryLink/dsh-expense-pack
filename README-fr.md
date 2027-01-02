<div align="center">

# dsh-expense-pack

**Plugin local de déduplication de factures, rapprochement de reçus et imposition A4 pour DSH 0.4.x**

DSH 0.4.x · v0.1.2 · Plugin Local-Only · Zéro configuration

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · **Français** · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack` (Cordis ID : `perrylink-expense-pack`) prépare vos dossiers de notes de frais 100 % hors ligne. Il identifie factures PDF/OFD et justificatifs par Magic Bytes, déduplique via SHA-256 et code/numéro, rapproche les montants en centimes entiers `BigInt`, et produit des PDF A4 2-up/4-up ainsi que des feuilles UTF-8 BOM prêtes pour Excel.

## Fonctionnalités clés

- **Analyse Magic Bytes et métadonnées** : Parcourt le dossier local pour identifier factures PDF/OFD et reçus ; les PDF uniquement image sont signalés pour un OCR local préalable via `dsh-ingest`.
- **Double déduplication et alertes** : Déduplique par empreinte SHA-256 et code/numéro de facture, tout en signalant avoirs et risques de numérotation séquentielle.
- **Rapprochement exact en centimes entiers** : Associe factures et reçus en `BigInt` exact avec fenêtres de dates et liste les éléments non rapprochés.
- **Imposition A4 et feuille Excel** : Génère des PDF fusionnés A4 2-up / 4-up et des tableaux UTF-8 BOM via écriture atomique `.tmp → rename` sans modifier les originaux.

## Outils

| Outil | Niveau de risque | Description |
| --- | --- | --- |
| `expense_scan_folder` | R0 (Lecture seule locale) | Analyse le dossier local via Magic Bytes pour identifier factures PDF/OFD et reçus et extraire leurs métadonnées. |
| `expense_dedup_invoices` | R0 (Lecture seule locale) | Déduplique par SHA-256 et code/numéro, en signalant les avoirs et risques de numéros consécutifs. |
| `expense_match_slips` | R0 (Lecture seule locale) | Rapproche factures et reçus en centimes `BigInt` et fenêtres de dates, avec liste des écarts. |
| `expense_merge_a4_pdf` | R1 (Écriture locale) | Génère les mises en page d'imposition A4 2-up / 4-up et les PDF fusionnés. |
| `expense_fill_sheet` | R1 (Écriture locale) | Génère des feuilles détaillées de frais UTF-8 BOM prêtes pour Excel. |

## Installation

Prérequis : DSH `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` (aucune dépendance native).

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## Configuration

Ce plugin ne nécessite aucune configuration et fonctionne immédiatement sans paramètre ni clé API dans le panneau DSH. Les chemins de dossier et options de sortie sont transmis lors de l'appel des outils.

## Sécurité et confidentialité

- **Isolation d'exécution** : `Plugin Local-Only`. Fonctionne 100 % hors ligne, sans envoi de fichiers ni appel d'API fiscale ; l'écriture atomique `.tmp → rename` préserve intégralement les originaux.
- **Frontière des données** : `Egress: Unknown (Host-Managed)`. L'envoi externe éventuel des synthèses renvoyées dans la conversation dépend du fournisseur de modèle configuré dans l'hôte DSH.
- **Note PDF image** : Les PDF numérisés sans couche texte sont signalés afin d'appliquer un OCR local via `dsh-ingest` avant rapprochement.

## Documentation et licence

- Présentation marché (chinois) : [docs/MARKET-zh.md](docs/MARKET-zh.md)
- Présentation marché (anglais) : [docs/MARKET-en.md](docs/MARKET-en.md)
- Scénario de captures : [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- Licence : voir [LICENSE](LICENSE)
