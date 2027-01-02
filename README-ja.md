<div align="center">

# dsh-expense-pack

**DSH 0.4.x 向けローカル請求書重複検出・支払明細照合・A4 面付け経費精算プラグイン**

DSH 0.4.x · v0.1.2 · Plugin Local-Only · 設定不要

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · **日本語** · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack`（Cordis ID：`perrylink-expense-pack`）は、経費精算のローカル準備を 100% オフラインで自動化します。Magic Bytes で PDF/OFD 請求書と支払伝票を識別し、SHA-256 と請求書コード/番号で重複や赤字修正伝票を検出、`BigInt` 整数セント精度で照合した上で A4 2-up/4-up 印刷用 PDF と Excel 対応 UTF-8 BOM 明細表を生成します。

## 主な機能

- **Magic Bytes スキャンとメタデータ抽出**：ローカル精算フォルダから PDF/OFD 請求書と支払明細を識別します。画像のみの PDF は先に `dsh-ingest` でローカル OCR を行うようフラグ付けします。
- **二重重複検出とリスク警告**：SHA-256 ハッシュおよび請求書コード/番号で重複排除し、赤字修正伝票や連番リスクを警告します。
- **整数セント精度の照合**：`BigInt` 整数セントと日付ウィンドウで請求書と支払伝票を正確に突き合わせ、未照合項目を一覧化します。
- **A4 面付け PDF と Excel 明細表**：A4 2-up / 4-up 結合 PDF と UTF-8 BOM 精算シートを生成。`.tmp → rename` のアトミック書き込みで原本は一切変更しません。

## ツール一覧

| ツール名 | リスク区分 | 説明 |
| --- | --- | --- |
| `expense_scan_folder` | R0（ローカル読取専用） | Magic Bytes でローカルフォルダを走査し、PDF/OFD 請求書・支払明細のメタデータを抽出します。 |
| `expense_dedup_invoices` | R0（ローカル読取専用） | SHA-256 と請求書コード/番号で重複排除し、赤字伝票や連番リスクを検出します。 |
| `expense_match_slips` | R0（ローカル読取専用） | `BigInt` 整数セントと日付ウィンドウで請求書と支払伝票を照合し、未一致項目を一覧表示します。 |
| `expense_merge_a4_pdf` | R1（ローカル書込） | A4 2-up / 4-up 印刷面付けレイアウトおよび結合 PDF を生成します。 |
| `expense_fill_sheet` | R1（ローカル書込） | Excel ですぐ開ける UTF-8 BOM 経費精算明細表を生成します。 |

## インストール

動作要件：DSH `>=0.4.0-rc.1 <0.5.0-0`、Node.js `^24.22.3 || >=26.13.1`（ネイティブ依存なし）。

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## 設定

本プラグインは設定不要（ゼロコンフィグ）です。DSH プラグイン設定パネルでのパラメータやキー入力は不要で、フォルダパスや出力条件はツール実行時に指定します。

## セキュリティとプライバシー

- **実行分離**：`Plugin Local-Only`。100% オフラインで動作し、ファイルアップロードや税務当局 API 呼び出しは一切行いません。出力は `.tmp → rename` で安全に書き込み、原本ファイルを変更しません。
- **データ境界**：`Egress: Unknown (Host-Managed)`。会話に返された要約が外部送信されるかは、ホスト側のモデル設定に依存します。
- **スキャン PDF に関する注意**：画像のみの PDF は自動フラグ付けされ、`dsh-ingest` によるローカル OCR を案内します。

## ドキュメントとライセンス

- 中国語マーケット概要：[docs/MARKET-zh.md](docs/MARKET-zh.md)
- 英語マーケット概要：[docs/MARKET-en.md](docs/MARKET-en.md)
- スクリーンショット計画：[docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- ライセンス：[LICENSE](LICENSE) を参照
