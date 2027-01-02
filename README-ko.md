<div align="center">

# dsh-expense-pack

**DSH 0.4.x용 로컬 영수증 중복 검사·결제 전표 대조 및 A4 인쇄 병합 경비 정산 플러그인**

DSH 0.4.x · v0.1.2 · Plugin Local-Only · 설정 불필요

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · **한국어** · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack`(Cordis ID: `perrylink-expense-pack`)은 경비 정산 자료를 100% 오프라인으로 정리합니다. Magic Bytes로 PDF/OFD 인보이스와 결제 전표를 식별하고, SHA-256 및 인보이스 코드/번호로 중복과 적자 취소 전표를 검사하며, `BigInt` 정수 센트 정밀도로 대조한 뒤 A4 2-up/4-up 인쇄 PDF와 Excel 호환 UTF-8 BOM 정산표를 생성합니다.

## 핵심 기능

- **Magic Bytes 스캔 및 메타데이터 추출**: 로컬 경비 폴더의 PDF/OFD 인보이스와 결제 전표를 식별합니다. 이미지 전용 PDF는 `dsh-ingest` 로컬 OCR을 먼저 수행하도록 표시합니다.
- **이중 중복 제거 및 리스크 경고**: SHA-256 해시와 인보이스 코드/번호로 중복을 제거하고 적자 취소 전표 및 연번 리스크를 경고합니다.
- **정수 센트 정밀 전표 대조**: `BigInt` 정수 센트와 날짜 창으로 인보이스와 결제 전표를 매칭하고 미매칭 항목을 정리합니다.
- **A4 인쇄 배치 및 Excel 정산표**: A4 2-up / 4-up 병합 PDF와 UTF-8 BOM 경비 명세서를 생성하며, `.tmp → rename` 원자적 쓰기로 원본 파일을 건드리지 않습니다.

## 도구 목록

| 도구 이름 | 위험 등급 | 설명 |
| --- | --- | --- |
| `expense_scan_folder` | R0 (로컬 읽기 전용) | Magic Bytes로 로컬 정산 폴더를 스캔해 PDF/OFD 인보이스와 결제 전표 메타데이터를 추출합니다. |
| `expense_dedup_invoices` | R0 (로컬 읽기 전용) | SHA-256 및 인보이스 코드/번호로 중복 제거하고 적자 전표와 연번 리스크를 표시합니다. |
| `expense_match_slips` | R0 (로컬 읽기 전용) | `BigInt` 정수 센트 금액과 날짜 창으로 인보이스와 결제 전표를 대조해 미매칭 항목을 나열합니다. |
| `expense_merge_a4_pdf` | R1 (로컬 쓰기) | A4 2-up / 4-up 인쇄 배치 및 병합 PDF를 생성합니다. |
| `expense_fill_sheet` | R1 (로컬 쓰기) | Excel에서 바로 열 수 있는 UTF-8 BOM 경비 정산 명세서를 생성합니다. |

## 설치

요구 사항: DSH `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` (네이티브 의존성 없음).

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## 설정

이 플러그인은 별도 설정이 필요 없는 제로 컨피그 방식입니다. DSH 플러그인 설정 패널에 매개변수나 API 키를 입력할 필요 없이 도구 호출 시 폴더 경로와 출력 옵션을 직접 전달하면 됩니다.

## 보안 및 개인정보

- **실행 격리**: `Plugin Local-Only`. 100% 오프라인으로 동작하며 파일 업로드나 세무 당국 API 호출이 전혀 없습니다. `.tmp → rename` 원자적 쓰기를 사용해 원본 영수증을 수정하지 않습니다.
- **데이터 경계**: `Egress: Unknown (Host-Managed)`. 대화로 반환된 요약의 외부 전송 여부는 호스트에 구성된 모델 엔드포인트에 따라 달라집니다.
- **이미지 PDF 안내**: 스캔된 이미지 전용 PDF는 자동으로 표시되어 `dsh-ingest` 로컬 OCR을 먼저 수행하도록 안내합니다.

## 문서 및 라이선스

- 중국어 마켓 안내: [docs/MARKET-zh.md](docs/MARKET-zh.md)
- 영문 마켓 안내: [docs/MARKET-en.md](docs/MARKET-en.md)
- 스크린샷 스토리보드: [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- 라이선스: [LICENSE](LICENSE) 참조
