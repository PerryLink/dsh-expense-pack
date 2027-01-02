<div align="center">

# dsh-expense-pack

**Plugin local de deduplicación de facturas, cruce de recibos e imposición A4 para DSH 0.4.x**

DSH 0.4.x · v0.1.2 · Plugin Local-Only · Sin configuración

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · **Español** · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack` (Cordis ID: `perrylink-expense-pack`) prepara reembolsos 100% sin conexión. Identifica facturas PDF/OFD y comprobantes de pago mediante Magic Bytes, deduplica por SHA-256 y código/número de factura, cruza importes en centavos enteros `BigInt` y genera PDFs A4 2-up/4-up junto con hojas UTF-8 BOM listas para Excel.

## Capacidades principales

- **Escaneo por Magic Bytes y extracción**: Detecta facturas PDF/OFD y recibos en carpetas locales; los PDF solo de imagen se marcan para OCR local previo con `dsh-ingest`.
- **Doble deduplicación y alertas**: Elimina duplicados por SHA-256 y código/número de factura, señalando notas de crédito y riesgos de numeración secuencial.
- **Cruce exacto en centavos enteros**: Empareja facturas y comprobantes usando `BigInt` exacto y ventanas de fecha, listando elementos sin coincidencia.
- **Imposición A4 y hoja para Excel**: Genera PDFs combinados A4 2-up / 4-up y hojas UTF-8 BOM con escritura atómica `.tmp → rename` sin alterar los originales.

## Herramientas

| Herramienta | Nivel de riesgo | Descripción |
| --- | --- | --- |
| `expense_scan_folder` | R0 (Solo lectura local) | Escanea la carpeta local mediante Magic Bytes para identificar facturas PDF/OFD y comprobantes y extraer metadatos. |
| `expense_dedup_invoices` | R0 (Solo lectura local) | Deduplica por SHA-256 y código/número de factura, marcando notas de crédito y riesgos secuenciales. |
| `expense_match_slips` | R0 (Solo lectura local) | Cruza facturas y comprobantes usando centavos enteros `BigInt` y ventanas de fecha, listando no coincidentes. |
| `expense_merge_a4_pdf` | R1 (Escritura local) | Genera diseños de imposición A4 2-up / 4-up y PDFs combinados para impresión. |
| `expense_fill_sheet` | R1 (Escritura local) | Genera hojas de detalle de reembolso UTF-8 BOM listas para Excel. |

## Instalación

Requisitos: DSH `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` (sin dependencias nativas).

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## Configuración

Este plugin no requiere configuración y funciona de inmediato sin parámetros ni claves API en el panel de DSH. Las rutas de carpeta y opciones de salida se pasan al invocar cada herramienta.

## Seguridad y privacidad

- **Aislamiento de ejecución**: `Plugin Local-Only`. Funciona 100% sin conexión, sin subidas ni llamadas a APIs fiscales; escribe de forma atómica `.tmp → rename` sin modificar los archivos originales.
- **Frontera de datos**: `Egress: Unknown (Host-Managed)`. La salida de datos de los resúmenes devueltos al chat depende del modelo configurado en el host DSH.
- **PDF solo de imagen**: Los PDF escaneados sin texto se marcan automáticamente para ejecutar OCR local con `dsh-ingest` antes del cruce.

## Documentación y licencia

- Resumen de mercado (chino): [docs/MARKET-zh.md](docs/MARKET-zh.md)
- Resumen de mercado (inglés): [docs/MARKET-en.md](docs/MARKET-en.md)
- Guion de capturas: [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- Licencia: ver [LICENSE](LICENSE)
