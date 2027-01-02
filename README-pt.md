<div align="center">

# dsh-expense-pack

**Plugin local de deduplicação de faturas, conciliação de comprovantes e imposição A4 para DSH 0.4.x**

DSH 0.4.x · v0.1.2 · Plugin Local-Only · Zero configuração

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · **Português** · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack` (Cordis ID: `perrylink-expense-pack`) organiza pacotes de reembolso 100% offline. Identifica faturas PDF/OFD e comprovantes via Magic Bytes, deduplica por SHA-256 e código/número, concilia valores em centavos inteiros `BigInt` e gera PDFs A4 2-up/4-up além de planilhas UTF-8 BOM prontas para Excel.

## Recursos principais

- **Varredura por Magic Bytes e metadados**: Identifica faturas PDF/OFD e comprovantes na pasta local; PDFs apenas de imagem são sinalizados para OCR local prévio via `dsh-ingest`.
- **Deduplicação dupla e alertas**: Remove duplicatas por SHA-256 e código/número da fatura, alertando sobre notas de crédito e numeração sequencial.
- **Conciliação exata em centavos inteiros**: Combina faturas e comprovantes com `BigInt` exato e janelas de data, listando itens não conciliados.
- **Imposição A4 e planilha Excel**: Gera PDFs mesclados A4 2-up / 4-up e planilhas UTF-8 BOM com escrita atômica `.tmp → rename` sem alterar arquivos originais.

## Ferramentas

| Ferramenta | Nível de risco | Descrição |
| --- | --- | --- |
| `expense_scan_folder` | R0 (Leitura local) | Varre a pasta local via Magic Bytes para identificar faturas PDF/OFD e comprovantes e extrair metadados. |
| `expense_dedup_invoices` | R0 (Leitura local) | Deduplica por SHA-256 e código/número, sinalizando notas de crédito e riscos sequenciais. |
| `expense_match_slips` | R0 (Leitura local) | Concilia faturas e comprovantes com centavos inteiros `BigInt` e janelas de data, listando pendências. |
| `expense_merge_a4_pdf` | R1 (Escrita local) | Gera layouts de imposição A4 2-up / 4-up e PDFs mesclados para impressão. |
| `expense_fill_sheet` | R1 (Escrita local) | Gera planilhas detalhadas de reembolso UTF-8 BOM prontas para Excel. |

## Instalação

Requisitos: DSH `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` (sem dependências nativas).

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## Configuração

Este plugin não exige configuração e funciona imediatamente sem parâmetros ou chaves de API no painel do DSH. Caminhos de pasta e opções de saída são informados ao chamar cada ferramenta.

## Segurança e privacidade

- **Isolamento de execução**: `Plugin Local-Only`. Executa 100% offline, sem uploads nem chamadas a APIs fiscais; grava de forma atômica `.tmp → rename` sem modificar os originais.
- **Fronteira de dados**: `Egress: Unknown (Host-Managed)`. O envio externo dos resumos retornados ao chat depende do endpoint de modelo configurado no host DSH.
- **PDFs apenas de imagem**: PDFs digitalizados sem texto são sinalizados para OCR local via `dsh-ingest` antes da conciliação.

## Documentação e licença

- Resumo de mercado (chinês): [docs/MARKET-zh.md](docs/MARKET-zh.md)
- Resumo de mercado (inglês): [docs/MARKET-en.md](docs/MARKET-en.md)
- Roteiro de capturas: [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- Licença: consulte [LICENSE](LICENSE)
