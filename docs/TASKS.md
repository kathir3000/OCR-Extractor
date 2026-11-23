# 📋 Project Tasks: OCR-Extractor

> Modular, token-efficient implementation tasks across 4 phases.  
> Each task is self-contained with explicit inputs, deliverables, and verification steps.

---

## 🧭 Progress Dashboard

- [x] **Phase 1: Foundation & Core OCR Pipeline (MVP)** `[8/8 completed]`
  - [x] Task 1.1: Project Skeleton & Package Setup
  - [x] Task 1.2: Page Range Parser & Validator
  - [x] Task 1.3: Image Preprocessing (Sharp)
  - [x] Task 1.4: PDF-to-Image Rasterizer (node-poppler)
  - [x] Task 1.5: Offline Tesseract.js OCR Engine (`eng+tam`)
  - [x] Task 1.6: Two-Column Spatial Splitter (X-Clustering)
  - [x] Task 1.7: Y-Overlap Entry Pairing Algorithm
  - [x] Task 1.8: Plain Text Serializer & Pipeline End-to-End Test
- [x] **Phase 2: DOCX Generation & CLI Interface** `[4/4 completed]`
  - [x] Task 2.1: DOCX Table & Sequential Writer (`docx` npm)
  - [x] Task 2.2: Text Layer Detector (Track A/B Bypass)
  - [x] Task 2.3: Optional Style Detection (Bold Headwords / Italic Citations)
  - [x] Task 2.4: Full CLI Interface (`commander`, `ora`, `chalk`)
- [x] **Phase 3: Local Web UI & Streaming Progress** `[4/4 completed]`
  - [x] Task 3.1: Express Server & File Upload Handling (`multer`)
  - [x] Task 3.2: Static Frontend Interface (Drag-and-Drop & Controls)
  - [x] Task 3.3: Server-Sent Events (SSE) Real-Time Progress
  - [x] Task 3.4: In-Browser Text Preview & Download Handling
- [x] **Phase 4: Testing, Hardening & Distribution** `[4/4 completed]`
  - [x] Task 4.1: Automated Unit Tests (`vitest`)
  - [x] Task 4.2: Edge Case & Alignment Hardening
  - [x] Task 4.3: Global CLI Binary Linking & Windows Path Validation
  - [x] Task 4.4: Complete User Documentation & Setup Guide

---

## 📦 Phase 1: Foundation & Core OCR Pipeline (MVP)

### Task 1.1: Project Skeleton & Package Setup
- **Goal:** Initialize Node.js TypeScript project with proper dependencies and scripts.
- **Files:** `package.json`, `tsconfig.json`, `.gitignore`, `src/types/index.ts`, `src/utils/config.ts`.
- **Verification:** Run `npm install` and verify `npx tsc --noEmit` exits cleanly.

### Task 1.2: Page Range Parser & Validator
- **Goal:** Implement parsing logic for ranges like `"all"`, `"1-5"`, `"3,7,10-15"`, with boundary clipping against total pages.
- **Files:** `src/utils/page-range.ts`, `tests/page-range.test.ts`.
- **Verification:** Unit test covering valid ranges, overlapping numbers, out-of-bounds, and sorting.

### Task 1.3: Image Preprocessing with Sharp
- **Goal:** Build image cleaner pipeline (grayscale, contrast normalization, edge sharpening) to optimize OCR text recognition.
- **Files:** `src/core/preprocessor.ts`.
- **Verification:** Feed a sample scanned page and verify output image is clean binary/grayscale PNG.

### Task 1.4: PDF-to-Image Rasterizer
- **Goal:** Convert target PDF pages to 300 DPI PNG images using `node-poppler` into a `.temp/` directory.
- **Files:** `src/core/pdf-to-image.ts`.
- **Verification:** Convert page 1 of sample PDF, assert PNG created at expected DPI.

### Task 1.5: Offline Tesseract.js OCR Engine
- **Goal:** Initialize Tesseract worker pointing to local `tessdata/` for `eng+tam`, parse HOCR output into `TextItem[]` with coordinates.
- **Files:** `src/core/ocr-engine.ts`, `tessdata/eng.traineddata.gz`, `tessdata/tam.traineddata.gz`.
- **Verification:** Run OCR on sample image offline (no internet), assert Tamil and English Unicode characters returned with non-empty bounding boxes.

### Task 1.6: Two-Column Spatial Splitter
- **Goal:** Partition recognized `TextItem[]` into `left` (English) and `right` (Tamil) based on horizontal page midpoint and column gutter gaps.
- **Files:** `src/core/column-splitter.ts`.
- **Verification:** Run splitter on sample dictionary page, verify English headwords land in `left` and Tamil in `right`.

### Task 1.7: Y-Overlap Entry Pairing Algorithm
- **Goal:** Group lines into entry blocks within each column and match left English entries with right Tamil meanings by vertical $[y_{\text{start}}, y_{\text{end}}]$ overlap.
- **Files:** `src/core/entry-pairer.ts`.
- **Verification:** Assert entries like "Baby", "baby boy", "baby food" pair with their respective Tamil counterparts and are not bulk-grouped.

### Task 1.8: Plain Text Serializer & Pipeline End-to-End Test
- **Goal:** Wire together: Input $\rightarrow$ Preprocessing $\rightarrow$ OCR $\rightarrow$ Column Split $\rightarrow$ Pair $\rightarrow$ Serialized TXT output.
- **Files:** `src/writers/txt-writer.ts`, `src/core/pipeline.ts`.
- **Verification:** Run pipeline on 1 page of sample scanned image, generate `.txt`, inspect paired entries.

---

## 📄 Phase 2: DOCX Generation & CLI Interface

### Task 2.1: DOCX Table & Sequential Writer
- **Goal:** Implement Word document generation using `docx` package. Support both 2-column table mode (default) and sequential mode.
- **Files:** `src/writers/docx-writer.ts`.
- **Verification:** Generate `.docx` file, open and verify tables/text are properly structured and Tamil Unicode displays correctly.

### Task 2.2: Text Layer Detector (Track A/B Bypass)
- **Goal:** Check if input PDF already contains a digital or OCR overlay text layer (`pdf.js-extract`). If text is detected, bypass slow OCR and extract directly.
- **Files:** `src/core/track-detector.ts`.
- **Verification:** Test against a digital PDF and a scanned PDF; confirm correct track selection.

### Task 2.3: Optional Style Detection (Bold/Italic)
- **Goal:** Detect headword boldness (first word ending in `:`) and grammatical italics (patterns like `n.`, `v.`, `(S. ...)`) and apply runs when `--preserve-styles` is set.
- **Files:** `src/core/layout-analyzer.ts`, update `src/writers/docx-writer.ts`.
- **Verification:** Inspect generated DOCX with `--preserve-styles` to confirm bold headwords.

### Task 2.4: Full CLI Interface
- **Goal:** Build full CLI using `commander`, `ora` spinners, `chalk` messaging, and progress monitoring.
- **Files:** `src/cli.ts`.
- **Verification:** Execute `npx tsx src/cli.ts sample.pdf -p 1 -f docx` and observe clean command output.

---

## 🌐 Phase 3: Local Web UI & Streaming Progress

### Task 3.1: Express Server & File Upload Handling
- **Goal:** Set up local Express HTTP server on port 3000 with `multer` multipart file upload handling and cleanup.
- **Files:** `src/server.ts`.
- **Verification:** Test upload endpoint with `curl` or browser form.

### Task 3.2: Static Frontend Interface
- **Goal:** Build clean, offline-bundled single-page interface with drag-and-drop file upload, page range inputs, format toggle (DOCX / TXT), and style checkbox.
- **Files:** `web/public/index.html`, `web/public/style.css`, `web/public/app.js`.
- **Verification:** Load `http://localhost:3000` in browser; verify all assets load with zero external network requests.

### Task 3.3: Server-Sent Events (SSE) Progress
- **Goal:** Stream live per-page processing status (e.g. "Page 3/10: Running OCR...") from Express to frontend via SSE.
- **Files:** `src/server.ts`, `web/public/app.js`.
- **Verification:** Upload a 3-page document and observe real-time progress bar updates in browser.

### Task 3.4: In-Browser Text Preview & Download Handling
- **Goal:** Show extracted paired text preview in browser and serve generated `.docx` / `.txt` file download.
- **Files:** `web/public/app.js`, `src/server.ts`.
- **Verification:** Click "Download" button and verify downloaded file matches preview.

---

## 🛡️ Phase 4: Testing, Hardening & Distribution

### Task 4.1: Automated Unit Tests
- **Goal:** Unit test suite covering page range parsing, column splitting, overlap matching, and writers.
- **Files:** `tests/*.test.ts`, `vitest.config.ts`.
- **Verification:** Run `npm test` and assert all tests pass.

### Task 4.2: Edge Case & Alignment Hardening
- **Goal:** Handle skewed scans, single-column intro pages, blank pages, and non-paired entries cleanly with fallbacks.
- **Files:** `src/core/entry-pairer.ts`, `src/core/column-splitter.ts`.
- **Verification:** Run against test fixtures representing edge cases (title page, header line, broken line).

### Task 4.3: Global CLI Binary Linking
- **Goal:** Configure `package.json` `bin` field, add `#!/usr/bin/env node` shebang, compile with `tsc`, verify global execution.
- **Files:** `package.json`, `dist/cli.js`.
- **Verification:** Run `npm link` and execute `ocr-extract --help` from any directory.

### Task 4.4: User Documentation & Setup Guide
- **Goal:** Comprehensive documentation covering Windows/Linux setup, Poppler installation, offline language pack verification, and CLI/Web workflows.
- **Files:** `README.md`.
- **Verification:** Review documentation for completeness and clarity.
