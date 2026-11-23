# Architecture Decision Records (ADRs)

This directory documents key architectural decisions for **OCR-Extractor**.

| ADR | Title | Status | Date |
|---|---|---|---|
| [ADR-0001](./0001-language-and-runtime-selection.md) | Node.js and TypeScript as Core Runtime | Accepted | 2026-11-23 |
| [ADR-0002](./0002-ocr-engine-and-offline-traineddata.md) | Tesseract.js (WASM) with Local Traineddata for Offline OCR | Accepted | 2026-11-23 |
| [ADR-0003](./0003-entry-pairing-and-layout-reconstruction.md) | Two-Column Spatial Analysis and Entry Pairing (Avoiding Bulk Grouping) | Accepted | 2026-11-23 |
| [ADR-0004](./0004-pdf-rasterization-strategy.md) | PDF-to-Image Conversion Strategy (Poppler / Sharp) | Accepted | 2026-11-23 |
| [ADR-0005](./0005-output-formats-and-document-generation.md) | Primary Output Generation (DOCX Table + TXT Sequential) | Accepted | 2026-11-23 |
| [ADR-0006](./0006-local-only-execution-model.md) | Local-Only Execution (CLI + Express Localhost, Zero Cloud) | Accepted | 2026-11-23 |
