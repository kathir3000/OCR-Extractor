# 📄 OCR-Extractor

> Fast, offline bilingual (English &amp; Tamil) document text extractor with two-column layout preservation.  
> Works with scanned PDFs and images without any cloud or AI/LLM dependency.

---

## 🌟 Highlights

- **100% Offline & Private:** Powered by `tesseract.js` WebAssembly with local `tam` + `eng` language packs. Zero network requests at runtime.
- **Two-Column Dictionary Preservation:** Avoids naive "bulk grouping". Left-column English entries pair directly with right-column Tamil meanings row-by-row.
- **Multiple Output Formats:**
  - **DOCX (Word Document):** Clean 2-column table layout (default) or sequential layout.
  - **TXT (Plain Text):** Structured text with distinct entry separators.
- **Dual Interfaces:**
  - **CLI:** Command-line tool with progress spinners, page ranges, and customizable options.
  - **Web UI:** Local browser interface on `http://localhost:3000` with drag-and-drop file upload, live preview, and download.

---

## 📋 Documentation & Architecture

- **Preflight Plans:** Located in [`docs/`](./docs/)
  - [v1 (Python Proposal)](./docs/preflight-plan-v1-python.md)
  - [v2 (Node.js Proposal)](./docs/preflight-plan-v2-nodejs.md)
  - [v3 (TDL Hybrid Analysis)](./docs/preflight-plan-v3-tdl-hybrid.md)
  - [v4 Final (Offline Scanned Dictionary Plan)](./docs/preflight-plan-v4-final.md)
- **Architecture Decision Records:** Located in [`docs/adr/`](./docs/adr/)
  - [ADR-0001: Node.js and TypeScript Runtime](./docs/adr/0001-language-and-runtime-selection.md)
  - [ADR-0002: Tesseract.js WASM Offline Engine](./docs/adr/0002-ocr-engine-and-offline-traineddata.md)
  - [ADR-0003: Two-Column Spatial Split & Pairing](./docs/adr/0003-entry-pairing-and-layout-reconstruction.md)
  - [ADR-0004: PDF Rasterization Strategy](./docs/adr/0004-pdf-rasterization-strategy.md)
  - [ADR-0005: Output Formats & Word Generation](./docs/adr/0005-output-formats-and-document-generation.md)
  - [ADR-0006: Local-Only Execution Model](./docs/adr/0006-local-only-execution-model.md)
- **Phase Tasks & Tracking:** [`docs/TASKS.md`](./docs/TASKS.md)

---

## ⚙️ Prerequisites

1. **Node.js (v18 or higher)**
2. **Poppler (for PDF rasterization on Windows):**
   - Download the latest Windows release from [poppler-windows](https://github.com/oschwartz10612/poppler-windows/releases).
   - Extract to `C:\poppler` and add `C:\poppler\Library\bin` to your system `PATH`.
   *(Note: Poppler is only needed for scanned PDFs. Pure image files like JPG/PNG do not require Poppler).*
3. **Language Packs:**
   - Download `eng.traineddata.gz` and `tam.traineddata.gz` into [`tessdata/`](./tessdata/) as described in `tessdata/README.md`.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run CLI
```bash
# Extract pages 1 to 5 to DOCX
npx tsx src/cli.ts sample.pdf -p 1-5 -f docx

# Extract specific pages to TXT
npx tsx src/cli.ts sample.pdf -p 1,3,5 -f txt

# Process an image file directly
npx tsx src/cli.ts scan.jpg -f docx
```

### 3. Run Web UI
```bash
npm run dev:web
```
Open `http://localhost:3000` in your web browser. Drag and drop any PDF or image file, select page range and format, and click **Start Extraction**.

### 4. Run Unit Tests
```bash
npm test
```
