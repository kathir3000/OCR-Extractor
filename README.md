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

**Zero manual setup needed!** Everything is already pre-bundled:
- ✅ **Node.js (v18+)** is the only requirement (already installed).
- ✅ **Poppler binaries:** Pre-bundled via `pdf-poppler` (no manual Windows PATH setup needed).
- ✅ **Language packs:** Pre-downloaded in `tessdata/` (`eng.traineddata.gz` and `tam.traineddata.gz`).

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
# Run once (manual restart needed for backend changes)
npm run dev:web

# Run with auto-restart on backend code changes (built-in watch via tsx, like nodemon)
npm run dev:web:watch
```
Open `http://localhost:3000` in your web browser. Drag and drop any PDF or image file, select page range and format, and click **Start Extraction**.

> **Note:** Frontend edits (`web/public/*`) only need a browser refresh. Backend edits (`src/*`) auto-restart when using `npm run dev:web:watch`.

### 4. Run Unit Tests
```bash
npm test
```

---

## 📜 Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run build` | Compiles TypeScript (`src/`) into JavaScript (`dist/`). Needed before `npm start` or global `ocr-extract` CLI. |
| `npm run dev:cli -- <file> [options]` | Runs CLI directly from TypeScript source via `tsx` without building `dist/`. |
| `npm run dev:web` | Starts Express Web UI server directly from TypeScript source (`src/server.ts`). |
| `npm run dev:web:watch` | Same as `dev:web`, plus watches `src/` and auto-restarts on file changes (replaces `nodemon`). |
| `npm start` | Runs compiled production server (`node dist/server.js`). Requires `npm run build` first. |
| `npm test` | Runs entire Vitest suite once (`vitest run`) and exits. |
| `npm run test:watch` | Runs Vitest in interactive watch mode, re-running tests on file saves. |

---

## 📄 License

This project is licensed under the [MIT License](./LICENSE).
