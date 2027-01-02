<div align="center">

# dsh-expense-pack

**面向 DSH 0.4.x 的本地發票查重、支付憑證核對與 A4 拼版報銷打包外掛**

DSH 0.4.x · v0.1.3 · Plugin Local-Only · 零配置

[简体中文](README.md) · [English](README-en.md) · **繁體中文** · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack`（Cordis ID：`perrylink-expense-pack`）專為差旅與日常報銷整理打造，100% 在本地透過 Magic Bytes 辨識 PDF/OFD 發票與支付水單，依 SHA-256 與發票代碼/號碼查重並預警紅字沖紅與連號風險，以 `BigInt` 整數分精度核對憑證，輸出 A4 2-up/4-up 列印拼版 PDF 與 Excel 可直接開啟的 UTF-8 BOM 報銷明細表。

## 核心能力

- **Magic Bytes 掃描與中繼資料擷取**：自動掃描本地報銷目錄，依檔案頭辨識 PDF/OFD 發票與支付憑證；純圖片掃描件將提示先透過 `dsh-ingest` 本地 OCR 處理。
- **雙重查重與合規預警**：同時以 SHA-256 雜湊與發票代碼/號碼去重，自動標記紅字沖紅發票與連號風險。
- **整數分精度發票—水單核對**：全程採 `BigInt` 整數分依金額與日期視窗配對發票與支付憑證，清楚列出未配對項目。
- **A4 列印拼版與 Excel 報銷表**：一鍵產生 A4 2-up / 4-up 拼版合併 PDF 與 UTF-8 BOM 報銷明細表，採 `.tmp → rename` 原子寫入且絕不修改原始票據。

## 工具一覽

| 工具名 | 風險等級 | 說明 |
| --- | --- | --- |
| `expense_scan_folder` | R0（本地唯讀） | 透過 Magic Bytes 掃描本地報銷目錄，辨識 PDF/OFD 發票與支付水單並擷取中繼資料。 |
| `expense_dedup_invoices` | R0（本地唯讀） | 依 SHA-256 與發票代碼/號碼查重，標記紅字沖紅與連號風險。 |
| `expense_match_slips` | R0（本地唯讀） | 以 `BigInt` 整數分金額與日期視窗核對發票與支付水單，列出未配對項目。 |
| `expense_merge_a4_pdf` | R1（本地寫） | 產生 A4 2-up / 4-up 列印拼版佈局與合併 PDF 檔案。 |
| `expense_fill_sheet` | R1（本地寫） | 產生 Excel 可直接開啟的 UTF-8 BOM 報銷明細表。 |

## 安裝

環境需求：DSH `>=0.4.0-rc.1 <0.5.0-0`，Node.js `^24.22.3 || >=26.13.1`（零原生依賴）。

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## 配置說明

本外掛採用零配置設計，安裝後即可使用，無需在 DSH 外掛設定面板填寫任何參數或金鑰。報銷目錄路徑、拼版模式與輸出位置均於呼叫工具時傳入。

## 安全與隱私邊界

- **執行隔離層級**：`Plugin Local-Only`。外掛 100% 本地離線執行，無任何檔案上傳，不呼叫稅務機關查驗介面；輸出採 `.tmp → rename` 原子替換，不修改原始票據。
- **端到端資料邊界**：`Egress: Unknown (Host-Managed)`。本地工具回傳至對話的摘要是否外送，取決於宿主設定的模型服務端點。
- **掃描件提示**：純圖片掃描 PDF 會自動標記，建議先經 `dsh-ingest` 進行本地 OCR 後再核對。

## 文件與授權

- 簡體中文市場說明：[docs/MARKET-zh.md](docs/MARKET-zh.md)
- English Market Brief: [docs/MARKET-en.md](docs/MARKET-en.md)
- 截圖分鏡與擷取規劃：[docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- 授權條款：見 [LICENSE](LICENSE)
