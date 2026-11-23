# 🛫 Preflight Plan v2: OCR-Extractor — Node.js / TypeScript

> Same goal as v1, rebuilt on the Node.js ecosystem  
> **Project:** `d:\VadivamaiRepo\OCR-Extractor`  
> **Date:** 2026-11-23  
> **Companion:** [v1 Python Plan](file:///C:/Users/kathi/.gemini/antigravity/brain/1a22e74a-66da-4461-b505-4e6f6c9434f8/preflight-plan.md)

---

## 1. v1 ↔ v2 Library Mapping

| Concern | v1 (Python) | v2 (Node.js / TypeScript) | Notes |
|---|---|---|---|
| **PDF text extraction** | `PyMuPDF` (fitz) | `pdf.js-extract` | Both provide x,y coords + font info. pdf.js-extract wraps Mozilla's pdfjs |
| **PDF fallback** | `pdfplumber` | `pdf2json` | Structured JSON output with layout data |
| **OCR engine** | `pytesseract` → native Tesseract binary | `tesseract.js` | Pure JS/WASM — no system binary needed ✅ |
| **Image preprocessing** | `opencv-python` (OpenCV) | `sharp` (libvips) + optional `opencv4nodejs` | Sharp covers grayscale/sharpen/normalize; OpenCV for deskew |
| **PDF → Image** | `pdf2image` (Poppler) | `pdf-poppler` / `node-poppler` / `pdf-to-img` | Multiple options; `node-poppler` most flexible |
| **DOCX output** | `python-docx` | `docx` (npm) | Excellent — tables, bold, italic, lists, images |
| **RTF output** | `PyRTF3` | `@happy-doc/rtf` or `html-to-rtf` | Thinner ecosystem than Python |
| **MD output** | String formatting | String formatting | Identical approach |
| **TXT output** | Plain write | Plain write | Identical |
| **CLI framework** | `click` | `commander` + `chalk` + `ora` | Commander.js is the standard |
| **Web UI** | `Flask` | `Express` + vanilla HTML/JS | Native to Node.js ecosystem |
| **Progress** | `tqdm` | `ora` (spinner) + `cli-progress` | CLI progress bars |
| **Tamil lang data** | Tesseract `tam.traineddata` (system) | `tam.traineddata.gz` (bundled in project) | tesseract.js loads from local `tessdata/` folder |

---

## 2. Honest Performance Comparison

> [!WARNING]
> **OCR speed is the critical tradeoff.** tesseract.js runs the Tesseract engine via WebAssembly, not native C++ — expect 1.5×–3× slower per page than Python's `pytesseract`.

| Metric | v1 Python | v2 Node.js | Delta |
|---|---|---|---|
| **Digital PDF extraction** | ~0.1s/page | ~0.1s/page | ≈ Equal |
| **OCR per page (300 DPI)** | ~2-4s/page | ~4-8s/page | **~2× slower** (WASM overhead) |
| **OCR initialization** | ~0.1-0.5s | ~1-5s | **Slower first call** (WASM heap setup) |
| **Memory (OCR active)** | ~50-150 MB | ~200-400 MB | **Higher** (WASM heap allocation) |
| **Batch 50 pages OCR** | ~2-3 min | ~4-7 min | **Noticeable gap** |
| **Image preprocessing** | OpenCV (full featured) | Sharp (basic) | **Python wins** (deskew, adaptive binarize) |
| **System deps needed** | Tesseract binary + Poppler | None (or Poppler only) | **Node.js wins** — tesseract.js is pure JS |
| **Cross-platform install** | Medium friction | Low friction | **Node.js wins** — `npm install` and go |

### Bottom line
- **Digital PDFs** → performance is **identical** (both parse text directly)
- **Scanned PDFs** → Python is **~2× faster** for OCR, has better image preprocessing
- **Installation ease** → Node.js **wins big** — no system binary installs for OCR

---

## 3. Architecture

```mermaid
flowchart LR
    subgraph Input["📄 Input Layer"]
        CLI["CLI\n(Commander.js)"]
        WEB["Web UI\n(Express + Multer)"]
    end

    subgraph Core["⚙️ Core Engine (TypeScript)"]
        DET["Auto-Detect\nDigital vs Scanned"]
        EXT_D["Digital Extractor\n(pdf.js-extract)"]
        PRE["Image Preprocessor\n(Sharp)"]
        PDF2IMG["PDF → Image\n(node-poppler)"]
        EXT_O["OCR Extractor\n(tesseract.js)"]
        FMT["Format Reconstructor\n(column clustering)"]
    end

    subgraph Output["📤 Output Layer"]
        DOCX["DOCX Writer\n(docx npm)"]
        TXT["TXT Writer"]
        MD["MD Writer"]
        RTF["RTF Writer\n(@happy-doc/rtf)"]
    end

    CLI --> DET
    WEB --> DET
    DET -->|digital| EXT_D
    DET -->|scanned| PDF2IMG --> PRE --> EXT_O
    EXT_D --> FMT
    EXT_O --> FMT
    FMT --> DOCX
    FMT --> TXT
    FMT --> MD
    FMT --> RTF
```

---

## 4. Key Advantage: Zero Binary Install for OCR

```mermaid
flowchart TD
    subgraph v1["v1 Python Setup"]
        P1["Install Python 3.9+"] --> P2["Install Tesseract binary"]
        P2 --> P3["Download tam.traineddata"]
        P3 --> P4["Install Poppler"]
        P4 --> P5["pip install requirements"]
        P5 --> P6["Configure PATH variables"]
    end

    subgraph v2["v2 Node.js Setup"]
        N1["Install Node.js 18+"] --> N2["npm install"]
        N2 --> N3["Done ✅"]
    end

    style v2 fill:#d4edda,stroke:#155724
    style v1 fill:#fff3cd,stroke:#856404
```

> [!TIP]
> `tesseract.js` bundles the OCR engine as WASM — no Tesseract binary install. Tamil traineddata ships as a `.gz` file inside the project's `tessdata/` folder. True `npm install` → go experience.

---

## 5. Project Structure

```
OCR-Extractor/
├── src/                          # TypeScript source
│   ├── index.ts                  # Main exports
│   ├── cli.ts                    # CLI entry point (Commander.js)
│   ├── server.ts                 # Express web server
│   ├── core/
│   │   ├── detector.ts           # Digital vs scanned detection
│   │   ├── digital-extractor.ts  # pdf.js-extract based
│   │   ├── ocr-extractor.ts      # tesseract.js based
│   │   ├── preprocessor.ts       # Sharp image preprocessing
│   │   ├── pdf-to-image.ts       # PDF page → image conversion
│   │   └── formatter.ts          # Column clustering + structure reconstruction
│   ├── writers/
│   │   ├── docx-writer.ts        # docx npm — tables, bold, italic
│   │   ├── txt-writer.ts         # Plain text
│   │   ├── md-writer.ts          # Markdown
│   │   └── rtf-writer.ts         # @happy-doc/rtf
│   └── utils/
│       ├── page-range.ts         # Parse "1-5,8,10-15" → number[]
│       └── config.ts             # Defaults, tessdata path, lang config
├── web/
│   ├── public/
│   │   ├── index.html            # Upload UI — drag-drop + settings
│   │   ├── style.css             # All styles bundled (no CDN)
│   │   └── app.js                # Vanilla JS — progress, download
│   └── views/                    # Optional: template partials
├── tessdata/                     # ⬇️ Pre-downloaded, offline ready
│   ├── eng.traineddata.gz
│   └── tam.traineddata.gz
├── tests/
│   ├── detector.test.ts
│   ├── extractors.test.ts
│   ├── writers.test.ts
│   └── fixtures/                 # Sample PDFs/images
├── dist/                         # Compiled JS output
├── package.json
├── tsconfig.json
├── .eslintrc.js
└── README.md
```

---

## 6. Technology Stack Detail

### Core Dependencies (`package.json`)

```json
{
  "dependencies": {
    "pdf.js-extract": "^0.2.1",
    "pdf2json": "^3.1.0",
    "tesseract.js": "^5.1.0",
    "sharp": "^0.33.0",
    "node-poppler": "^7.2.0",
    "docx": "^9.0.0",
    "@happy-doc/rtf": "^0.3.0",
    "express": "^4.21.0",
    "multer": "^1.4.5",
    "commander": "^12.0.0",
    "chalk": "^5.3.0",
    "ora": "^8.0.0",
    "cli-progress": "^3.12.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "@types/node": "^22.0.0",
    "@types/express": "^4.17.0",
    "@types/multer": "^1.4.0",
    "vitest": "^2.0.0",
    "tsx": "^4.0.0"
  }
}
```

### System-Level Requirements

| Dependency | Required? | Purpose |
|---|---|---|
| **Node.js 18+** | Yes | Runtime |
| **Poppler** | Only for scanned PDFs | PDF → image conversion (via `node-poppler`) |
| **Tesseract binary** | **No** ✅ | tesseract.js bundles WASM engine |

> [!NOTE]
> **Poppler is the only external binary** — needed to convert PDF pages to images for OCR track. For digital PDFs, zero system deps. Alternative: use `pdf-to-img` (pure JS) to eliminate Poppler entirely, but with lower quality renders.

---

## 7. Feature Breakdown by Phase

### Phase 1 — Core Engine (MVP)

| # | Feature | Library | Detail |
|---|---|---|---|
| 1.1 | **Page range parser** | Custom | Accept `all`, `1-5`, `3,7,10-15` — validate against page count |
| 1.2 | **Digital vs scanned detection** | `pdf.js-extract` | Extract text per page; if char count < threshold → scanned |
| 1.3 | **Digital text extraction** | `pdf.js-extract` | Get text items with `{str, x, y, width, height, font, fontSize}` |
| 1.4 | **Image preprocessing** | `sharp` | Grayscale → normalize → sharpen → threshold binarization |
| 1.5 | **PDF → Image** | `node-poppler` | Convert scanned pages to PNG at configurable DPI |
| 1.6 | **OCR extraction** | `tesseract.js` | Worker with `eng+tam` from local `tessdata/` — HOCR for positions |
| 1.7 | **Column detection** | Custom | x-coordinate clustering → left/right column separation |
| 1.8 | **TXT writer** | Built-in | Plain text, columns tab-separated |

### Phase 2 — Rich Output Formats

| # | Feature | Library | Detail |
|---|---|---|---|
| 2.1 | **DOCX writer** | `docx` npm | `Table` with two columns, `TextRun({bold:true})`, paragraph styles |
| 2.2 | **MD writer** | String template | `**headword**`, numbered lists, pipe-delimited tables |
| 2.3 | **RTF writer** | `@happy-doc/rtf` | Styled RTF with font attributes |
| 2.4 | **Format auto-mapping** | Custom | Font flags → style rules (bold → headword, italic → citation) |

### Phase 3 — CLI Interface

| # | Feature | Library | Detail |
|---|---|---|---|
| 3.1 | **CLI entry** | `commander` | `ocr-extract input.pdf -p 1-10 -f docx` |
| 3.2 | **Batch mode** | `glob` | `ocr-extract ./scans/*.pdf -f md --batch` |
| 3.3 | **Progress** | `ora` + `cli-progress` | Spinner per file, progress bar per page |
| 3.4 | **Colored output** | `chalk` | Error/success/warning colors |
| 3.5 | **Language flag** | Built-in | `--lang eng+tam` with local tessdata resolution |

### Phase 4 — Web UI

| # | Feature | Library | Detail |
|---|---|---|---|
| 4.1 | **Express server** | `express` + `multer` | File upload endpoint, static serving |
| 4.2 | **Upload UI** | Vanilla HTML/JS | Drag-drop zone, all assets bundled offline |
| 4.3 | **Settings panel** | HTML form | Page range, format dropdown, language picker |
| 4.4 | **SSE progress** | `EventSource` | Real-time per-page progress stream |
| 4.5 | **Preview** | HTML render | Show extracted text before download |
| 4.6 | **Download** | Express `res.download()` | Serve generated file |

### Phase 5 — Polish & Distribution

| # | Feature | Detail |
|---|---|---|
| 5.1 | **Build pipeline** | `tsc` compile → `dist/` with ESM + CJS support |
| 5.2 | **npm bin** | Register `ocr-extract` as global CLI via `package.json` `bin` field |
| 5.3 | **Standalone binary** | `pkg` or `esbuild` → single `.exe` for Windows (optional) |
| 5.4 | **Docker** | `Dockerfile` with Poppler pre-installed |
| 5.5 | **Test suite** | `vitest` — unit tests per module |
| 5.6 | **README** | Full usage, examples, troubleshooting |

---

## 8. CLI Design (Node.js)

```
Usage: ocr-extract [options] <input>

Extract text from PDF/images with OCR support

Arguments:
  input                    PDF or image file path (or glob for batch)

Options:
  -p, --pages <range>      Page range: "all", "1-5", "3,7,10-15"  (default: "all")
  -f, --format <type>      Output format: docx, txt, md, rtf      (default: "txt")
  -o, --output <path>      Output file path                        (default: auto-named)
  -l, --lang <codes>       OCR languages                           (default: "eng+tam")
  --dpi <number>           DPI for PDF→image                       (default: 300)
  --force-ocr              Force OCR even on digital PDFs
  --no-preprocess          Skip image preprocessing
  --batch                  Process multiple files from glob pattern
  -v, --verbose            Verbose logging
  -V, --version            Show version
  -h, --help               Show help
```

**Examples:**
```bash
# Install globally
npm install -g ocr-extractor

# Basic extraction
ocr-extract legal_dictionary.pdf -p 1-50 -f docx

# Image input
ocr-extract scan_page.jpg -f md -o output.md

# Batch
ocr-extract "./scans/*.pdf" -f txt --batch

# Force OCR, high DPI
ocr-extract mixed.pdf --force-ocr --dpi 600 -f docx
```

---

## 9. Image Preprocessing: Sharp vs OpenCV

> [!IMPORTANT]
> `sharp` handles **most** preprocessing but lacks advanced deskew. This matters for tilted scans.

| Capability | Sharp (libvips) | OpenCV (`opencv4nodejs`) |
|---|---|---|
| Grayscale conversion | ✅ `.grayscale()` | ✅ `cvtColor` |
| Normalize contrast | ✅ `.normalize()` | ✅ `equalizeHist` |
| Sharpen | ✅ `.sharpen()` | ✅ custom kernel |
| Global threshold (binarize) | ✅ `.threshold()` | ✅ `threshold` |
| Otsu adaptive threshold | ❌ | ✅ `THRESH_OTSU` |
| **Deskew (straighten tilted pages)** | ❌ | ✅ Hough lines / `minAreaRect` |
| Denoise | ✅ `.median()` | ✅ `fastNlMeansDenoising` |
| Resize | ✅ `.resize()` | ✅ `resize` |
| Native dep install | Easy (prebuilt) | **Painful** on Windows |

### Recommendation

```mermaid
flowchart TD
    Q{"Need deskew?"} -->|No — prints are straight| A["Use Sharp only\n(zero friction)"]
    Q -->|Yes — tilted scans| B{"Acceptable install complexity?"}
    B -->|Yes| C["Add opencv4nodejs\n(full preprocessing)"]
    B -->|No| D["Rely on Tesseract's\nbuilt-in deskew\n(--psm 1 / --deskew)"]

    style A fill:#d4edda,stroke:#155724
    style D fill:#fff3cd,stroke:#856404
```

**Default plan:** Start with **Sharp only** — covers 90% of cases. Add `opencv4nodejs` as optional enhancement later.

---

## 10. tesseract.js Offline Configuration

```typescript
// ocr-extractor.ts — key offline setup
import { createWorker } from 'tesseract.js';
import path from 'node:path';

const TESSDATA_DIR = path.join(__dirname, '..', 'tessdata');

async function createOCRWorker(lang: string = 'eng+tam') {
  const worker = await createWorker(lang, 1, {
    langPath: TESSDATA_DIR,     // Local traineddata — no network fetch
    cacheMethod: 'none',        // No CDN cache — fully offline
    logger: (m) => { /* progress callback */ },
  });
  return worker;
}
```

**Pre-bundled files in `tessdata/`:**
- `eng.traineddata.gz` (~4 MB)
- `tam.traineddata.gz` (~2 MB)

Downloaded once during project setup, committed to repo or downloaded via `postinstall` script.

---

## 11. Hybrid Architecture Option (Best of Both)

If OCR speed is critical, run Python OCR as a subprocess from Node.js:

```mermaid
flowchart LR
    NODE["Node.js App\n(CLI + Web UI)"] -->|Digital PDFs| PDFJS["pdf.js-extract\n(fast, native JS)"]
    NODE -->|Scanned PDFs| CHOICE{"OCR Engine?"}
    CHOICE -->|Default: Pure JS| TESS_JS["tesseract.js\n(WASM, slower)"]
    CHOICE -->|Optional: --fast-ocr| TESS_PY["Python pytesseract\n(subprocess, 2× faster)"]

    style TESS_PY fill:#fff3cd,stroke:#856404
    style TESS_JS fill:#d4edda,stroke:#155724
```

> [!NOTE]
> **Hybrid approach:** Node.js handles everything — UI, PDF parsing, output generation. For OCR, default to `tesseract.js` (zero deps). Offer `--fast-ocr` flag that shells out to native Tesseract binary (if installed) for 2× speed boost. User chooses based on their setup.

---

## 12. Open Design Decisions

| # | Decision | Options | Recommendation |
|---|---|---|---|
| **D1** | Build v2 Node.js **alongside** or **instead of** v1 Python? | A) Both in same repo (monorepo), B) Replace v1 entirely, C) Separate repos | **A) Same repo** — `packages/python/` + `packages/node/` or just one language |
| **D2** | PDF → Image library? | A) `node-poppler` (needs Poppler binary), B) `pdf-to-img` (pure JS, lower quality), C) `pdf2pic` (needs GraphicsMagick) | **A) node-poppler** — best quality, Poppler widely available |
| **D3** | Image preprocessing depth? | A) Sharp only (easy install), B) Sharp + opencv4nodejs (full featured, painful Windows install) | **A) Sharp only** to start — add OpenCV later if needed |
| **D4** | Hybrid OCR mode? | A) tesseract.js only (pure JS), B) Hybrid with optional native Tesseract fallback | **B) Hybrid** — default JS, `--fast-ocr` for native binary if available |
| **D5** | TypeScript strictness? | A) Strict mode, B) Relaxed | **A) Strict** — `"strict": true` in tsconfig |
| **D6** | Build only v2 (Node.js)? Or implement both v1 (Python) and v2? | Only Node.js, Both | **Your call** — impacts total effort |
| **D7** | Web framework? | A) Express (proven, simple), B) Fastify (faster), C) Hono (modern, lightweight) | **A) Express** — widest familiarity, offline-friendly |
| **D8** | Standalone `.exe` packaging? | A) Skip for now, B) `pkg`, C) `esbuild` + `nexe` | **A) Skip** — `npx ocr-extract` is enough initially |

---

## 13. Risk Assessment

| Risk | Impact | Probability | Mitigation |
|---|---|---|---|
| **tesseract.js OCR 2–3× slower** than native | High for large batch jobs | Certain | Hybrid mode with optional native binary; warn users about expected times |
| **Sharp lacks deskew** for tilted scans | Medium | Medium | Tesseract has built-in deskew (`--psm 1`); add opencv4nodejs later |
| **`opencv4nodejs` install fails on Windows** | Medium | High | Make it optional — Sharp-only is the default |
| **RTF library thinly maintained** | Low | Medium | Fallback: generate RTF manually (simple control words) or use `html-to-rtf` |
| **node-poppler needs Poppler binary** | Medium | Low | Provide install instructions per OS; offer `pdf-to-img` pure JS fallback |
| **Tamil WASM OCR accuracy** | Medium | Medium | Same Tesseract trained data as v1; accuracy is engine-level, not wrapper-level |
| **Large files (500+ pages)** exhaust WASM memory | High | Medium | Process pages sequentially with worker recycling; cap concurrent workers |

---

## 14. Implementation Estimates

| Phase | v1 Python | v2 Node.js | Node.js overhead reason |
|---|---|---|---|
| Phase 1 — Core | 3-4 hrs | 3-4 hrs | Same complexity, different libs |
| Phase 2 — Output | 2-3 hrs | 2-3 hrs | `docx` npm is excellent |
| Phase 3 — CLI | 1-2 hrs | 1-2 hrs | Commander.js ≈ Click |
| Phase 4 — Web | 2-3 hrs | 2-3 hrs | Express ≈ Flask for this scope |
| Phase 5 — Polish | 1-2 hrs | 2-3 hrs | TypeScript compilation + tessdata bundling |
| **Total** | **~10-14 hrs** | **~11-15 hrs** | ~1 hr extra for TS setup + tessdata |

---

## 15. Summary: When to Pick Which

| Criterion | v1 Python 🐍 | v2 Node.js 🟢 |
|---|---|---|
| **OCR speed (scanned docs)** | ✅ Faster (native C++) | ⚠️ Slower (WASM) |
| **Install simplicity** | ⚠️ Tesseract + Poppler binaries | ✅ `npm install` and go |
| **Image preprocessing** | ✅ OpenCV full suite | ⚠️ Sharp (basic) |
| **Digital PDF extraction** | ✅ PyMuPDF (excellent) | ✅ pdf.js-extract (excellent) |
| **DOCX generation** | ✅ python-docx | ✅ docx npm (arguably better API) |
| **Cross-platform** | ⚠️ Binary path issues on Windows | ✅ Cleaner cross-platform |
| **Web UI naturalness** | ⚠️ Flask (Python isn't native web) | ✅ Express (JS is web-native) |
| **Standalone binary** | ⚠️ PyInstaller (large, slow) | ⚠️ pkg (also imperfect) |
| **If existing team knows** | Python | TypeScript/JavaScript |

---

**Status:** ⏸️ Awaiting review — no code written.  
**Next step:** Your decisions on D1–D8, then implementation begins.
