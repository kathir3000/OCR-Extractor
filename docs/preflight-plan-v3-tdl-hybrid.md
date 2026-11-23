# 🛫 Preflight Plan v3: OCR-Extractor — Node.js / TypeScript

> Major revision based on Tamil Digital Library (TDL) text-layer discovery  
> **Project:** `d:\VadivamaiRepo\OCR-Extractor`  
> **Date:** 2026-11-23  
> **Previous:** [v1 Python](file:///C:/Users/kathi/.gemini/antigravity/brain/1a22e74a-66da-4461-b505-4e6f6c9434f8/preflight-plan.md) · [v2 Node.js](file:///C:/Users/kathi/.gemini/antigravity/brain/1a22e74a-66da-4461-b505-4e6f6c9434f8/preflight-plan-v2-nodejs.md)

---

## 1. Key Discovery: Text-Layer PDFs

````carousel
![TDL Book Page — சட்டச் சொல் அகராதி](/C:/Users/kathi/.gemini/antigravity/brain/1a22e74a-66da-4461-b505-4e6f6c9434f8/.user_uploaded/media_1795378346478_b6e647fb.jpg)
<!-- slide -->
![TDL PDF Viewer — Selectable OCR Text Overlay (blue highlights)](/C:/Users/kathi/.gemini/antigravity/brain/1a22e74a-66da-4461-b505-4e6f6c9434f8/.user_uploaded/media_1795378387041_9e7de024.jpg)
````

### What the screenshots reveal

The TDL PDF viewer at page 17/162 shows **blue-highlighted selectable text** over scanned book pages. This means:

| Layer | What it is |
|---|---|
| **Background** | Scanned page image (raster — the original book scan) |
| **Overlay** | Invisible text layer with OCR'd Unicode text, spatially mapped to exact positions |
| **Result** | PDF looks like a scan but text is searchable, selectable, and **directly extractable** |

> [!IMPORTANT]
> **This changes everything.** For PDFs with text overlay (like TDL), we **don't need OCR at all**. `pdf.js-extract` reads the hidden text layer directly — same speed as a fully digital PDF. No Tesseract, no image preprocessing, no WASM overhead.

### How the invisible text layer works in a PDF

```mermaid
flowchart TD
    A["Scanned Book Page\n(raster image)"] --> B["OCR Engine\n(Tesseract/ABBYY)"]
    B --> C["Recognized text +\ncoordinate mapping"]
    C --> D["PDF with 2 layers:"]
    D --> E["Layer 1: Original scan image\n(visible to user)"]
    D --> F["Layer 2: Invisible text overlay\n(Render Mode 3 — transparent)\nMapped to exact x,y positions"]
    F --> G["pdf.js reads this layer\ndirectly via getTextContent()"]
    G --> H["✅ Full text extraction\nwith positions — no OCR needed"]
```

---

## 2. Revised Scope: Generic Tool, 3 Extraction Tracks

Tool handles **any PDF or image**, not just dictionaries. Auto-detects which track to use:

```mermaid
flowchart TD
    INPUT["📄 Input: PDF or Image"] --> CHECK{"What kind of input?"}
    
    CHECK -->|"Image file\n(JPG/PNG/TIFF)"| TRACK_C
    CHECK -->|PDF| ANALYZE{"Analyze PDF pages"}
    
    ANALYZE -->|"Has text layer\n(char count > threshold)"| DETECT2{"Text from overlay\nor native digital?"}
    ANALYZE -->|"No text found\n(image-only PDF)"| TRACK_C
    
    DETECT2 -->|"Has images + text overlay\n(TDL-style scanned+OCR)"| TRACK_A
    DETECT2 -->|"Pure digital text\n(no background scan image)"| TRACK_B
    
    TRACK_A["🟢 Track A: Text-Layer Extraction\n━━━━━━━━━━━━━━━━━━━━\n• Read invisible text overlay\n• pdf.js-extract / pdfjs-dist\n• Fastest — no OCR needed\n• Best accuracy (pre-done OCR)"]
    
    TRACK_B["🟢 Track B: Digital PDF Extraction\n━━━━━━━━━━━━━━━━━━━━\n• Read native text content\n• pdf.js-extract / pdfjs-dist\n• Fastest — same as Track A\n• Font/style info available"]
    
    TRACK_C["🟡 Track C: OCR Fallback\n━━━━━━━━━━━━━━━━━━━━\n• Convert to image if PDF\n• Preprocess (Sharp)\n• Run tesseract.js OCR\n• Slowest — 2-8s/page"]
    
    TRACK_A --> FORMAT
    TRACK_B --> FORMAT
    TRACK_C --> FORMAT
    
    FORMAT["Format Reconstruction\n+ Output Generation"]

    style TRACK_A fill:#d4edda,stroke:#155724
    style TRACK_B fill:#d4edda,stroke:#155724
    style TRACK_C fill:#fff3cd,stroke:#856404
```

### Track comparison

| | Track A: Text-Layer | Track B: Digital PDF | Track C: OCR Fallback |
|---|---|---|---|
| **Example** | TDL PDFs, OCRmyPDF output | Word→PDF exports, LaTeX PDFs | Phone camera scans, old scanned books without overlay |
| **Speed** | ~0.05s/page | ~0.05s/page | ~4-8s/page |
| **Accuracy** | Depends on original OCR quality | 100% (native text) | ~80-95% (Tesseract) |
| **Needs Tesseract?** | ❌ No | ❌ No | ✅ Yes |
| **Needs PDF→Image?** | ❌ No | ❌ No | ✅ Yes |
| **Font/style info** | Limited (overlay may lack font metadata) | ✅ Full | ❌ Heuristic only |
| **Node.js capable?** | ✅ Fully | ✅ Fully | ✅ (slower than Python) |

> [!TIP]
> **For your TDL dictionary PDF — Track A handles it perfectly in Node.js.** Speed = identical to Python. No OCR engine needed. The heavy lifting (OCR) was already done by TDL when they created the PDF.

---

## 3. Answering Your Questions

### Q: "Why do we need PDF → Image library?"

**Only for Track C (OCR fallback).** When a PDF has zero text layer (pure scan, no overlay):

```mermaid
flowchart LR
    PDF["Image-only PDF\n(no text layer)"] -->|"Must convert to image first"| IMG["PNG/TIFF at 300 DPI"]
    IMG --> SHARP["Sharp preprocessing\n(grayscale, sharpen)"]
    SHARP --> TESS["tesseract.js OCR\n(reads image, outputs text)"]
```

**For Track A and B — not needed at all.** `pdf.js-extract` reads text directly from PDF structure.

### Q: "Can Node.js solve the need for the attached sample pics?"

**Yes — 100%.** Here's why:

| Your sample | Track | Node.js approach | Speed |
|---|---|---|---|
| TDL dictionary PDF (with text overlay) | **Track A** | `pdf.js-extract` reads overlay text directly | ⚡ Fast (~0.05s/page) |
| Original book pages (screenshots you attached in v1) | **Track C** | `tesseract.js` with `eng+tam` | 🐢 Slower (~4-8s/page, but works) |

**The TDL PDF is the ideal case** — text already extracted, we just read it.

### Q: "How to share and deploy?"

| Method | How it works | Best for | OCR (Track C) support? |
|---|---|---|---|
| **Local desktop** | `npm install` → `npm start` → open `localhost:3000` | Personal use, single user | ✅ Full |
| **npx (CLI)** | `npx ocr-extractor file.pdf -f docx` | Quick CLI usage | ✅ Full |
| **Firebase Hosting + Cloud Functions** | Static UI on CDN + Express API in Cloud Function | Sharing with others online | ⚠️ Limited — Cloud Functions have 540s timeout, cold starts, no Poppler binary |
| **GoDaddy shared hosting (cPanel)** | Upload via File Manager, use "Setup Node.js App" in cPanel | Existing GoDaddy plan | ⚠️ Limited — no Poppler, no tesseract binary; Track A/B work fine |
| **Docker** | `docker run -p 3000:3000 ocr-extractor` | Any server, full control | ✅ Full |
| **Electron desktop app** | Package as `.exe` / `.dmg` / `.AppImage` | Distribute to non-tech users | ✅ Full |
| **Vercel / Render** | Git push → auto deploy | Quick cloud sharing | ⚠️ Same serverless limits |

> [!WARNING]
> **Cloud/shared hosting constraint:** Track C (OCR) needs `tesseract.js` WASM engine running server-side, which requires significant memory (~200-400 MB) and CPU time — may hit limits on serverless/shared plans. **Tracks A and B work perfectly everywhere** since they're just parsing PDF bytes.

### Recommended deployment strategy

```mermaid
flowchart TD
    subgraph Phase1["Phase 1: Local"]
        L1["CLI: npx ocr-extract"]
        L2["Web: npm start → localhost:3000"]
    end
    
    subgraph Phase2["Phase 2: Share online"]
        F1["Firebase Hosting\n(Track A/B only — fast, free tier)"]
        F2["OR: GoDaddy cPanel\n(Track A/B only)"]
    end
    
    subgraph Phase3["Phase 3: Full features online"]
        D1["Docker on a VPS\n(DigitalOcean/GCP)\nAll tracks supported"]
    end
    
    subgraph Phase4["Phase 4: Desktop distribution"]
        E1["Electron app\n(.exe installer)\nAll tracks + offline"]
    end
    
    Phase1 --> Phase2
    Phase2 --> Phase3
    Phase3 --> Phase4
    
    style Phase1 fill:#d4edda,stroke:#155724
    style Phase2 fill:#cce5ff,stroke:#004085
```

---

## 4. Architecture (v3)

```mermaid
flowchart LR
    subgraph Input["📄 Input"]
        CLI["CLI\n(Commander.js)"]
        WEB["Web UI\n(Express + Multer)"]
    end

    subgraph Core["⚙️ Core Engine"]
        DET["Track Detector\n(analyze PDF structure)"]
        
        subgraph TrackAB["Track A/B — Direct Extraction"]
            PDFJS["pdf.js-extract\n/ pdfjs-dist"]
        end
        
        subgraph TrackC["Track C — OCR Fallback"]
            PDF2IMG["PDF→Image\n(node-poppler)"]
            SHARP["Preprocessing\n(Sharp)"]
            TESS["OCR\n(tesseract.js)"]
        end
        
        FMT["Layout Analyzer\n(column detect, structure)"]
    end

    subgraph Output["📤 Output"]
        DOCX["DOCX\n(docx npm)"]
        TXT["TXT"]
        MD["Markdown"]
        RTF["RTF"]
    end

    CLI --> DET
    WEB --> DET
    DET -->|"Track A/B"| PDFJS
    DET -->|"Track C"| PDF2IMG --> SHARP --> TESS
    PDFJS --> FMT
    TESS --> FMT
    FMT --> DOCX
    FMT --> TXT
    FMT --> MD
    FMT --> RTF
```

---

## 5. Project Structure (v3)

```
OCR-Extractor/
├── src/
│   ├── index.ts                  # Main exports
│   ├── cli.ts                    # Commander.js CLI
│   ├── server.ts                 # Express web server
│   ├── core/
│   │   ├── track-detector.ts     # Detect Track A/B/C per page
│   │   ├── text-layer-extractor.ts   # Track A+B: pdf.js-extract
│   │   ├── ocr-extractor.ts      # Track C: tesseract.js
│   │   ├── preprocessor.ts       # Track C: Sharp image cleanup
│   │   ├── pdf-to-image.ts       # Track C: PDF→image conversion
│   │   └── layout-analyzer.ts    # Column detection, structure mapping
│   ├── writers/
│   │   ├── docx-writer.ts
│   │   ├── txt-writer.ts
│   │   ├── md-writer.ts
│   │   └── rtf-writer.ts
│   └── utils/
│       ├── page-range.ts
│       └── config.ts
├── web/
│   └── public/
│       ├── index.html            # All-in-one offline UI
│       ├── style.css
│       └── app.js
├── tessdata/                     # Only needed for Track C
│   ├── eng.traineddata.gz
│   └── tam.traineddata.gz
├── tests/
│   ├── track-detector.test.ts
│   ├── text-layer.test.ts
│   ├── ocr.test.ts
│   ├── writers.test.ts
│   └── fixtures/
│       ├── digital.pdf           # Track B test
│       ├── text-layer.pdf        # Track A test (TDL-style)
│       ├── image-only.pdf        # Track C test
│       └── sample.jpg            # Track C test
├── dist/
├── package.json
├── tsconfig.json
└── README.md
```

---

## 6. Feature Breakdown by Phase (v3)

### Phase 1 — Core: Track A/B (Text-Layer + Digital PDFs)

**This alone covers TDL and most modern PDFs — no OCR needed.**

| # | Feature | Detail |
|---|---|---|
| 1.1 | Page range parser | `all`, `1-5`, `3,7,10-15` — validate against page count |
| 1.2 | Track detector | Per-page: check text content length. If > threshold → Track A/B, else Track C |
| 1.3 | Text-layer extractor | `pdf.js-extract`: get `{str, x, y, width, height, font, fontSize}` per text item |
| 1.4 | Layout analyzer | X-coordinate clustering → column detection. Y-sort within columns |
| 1.5 | TXT writer | Plain text with column separation |
| 1.6 | DOCX writer | `docx` npm — paragraphs, bold runs, tables for multi-column |

**Deliverable:** Working tool for TDL-style PDFs → DOCX/TXT output.

### Phase 2 — Track C: OCR Fallback

| # | Feature | Detail |
|---|---|---|
| 2.1 | PDF → image | `node-poppler` at configurable DPI |
| 2.2 | Image preprocessing | Sharp: grayscale → normalize → sharpen → threshold |
| 2.3 | tesseract.js OCR | Local `tessdata/`, `eng+tam`, HOCR for positions |
| 2.4 | Direct image input | Accept JPG/PNG/TIFF/BMP → OCR directly |
| 2.5 | Hybrid mode | `--fast-ocr` flag: shell to native Tesseract binary if available |

### Phase 3 — CLI + Rich Output

| # | Feature | Detail |
|---|---|---|
| 3.1 | CLI entry point | `ocr-extract input.pdf -p 1-10 -f docx` |
| 3.2 | MD writer | `**headword**`, lists, tables |
| 3.3 | RTF writer | `@happy-doc/rtf` or raw RTF |
| 3.4 | Batch mode | Glob patterns, multi-file processing |
| 3.5 | Progress + colors | `ora` spinner, `chalk` output, `cli-progress` bar |

### Phase 4 — Web UI

| # | Feature | Detail |
|---|---|---|
| 4.1 | Express server | File upload (Multer), static serving |
| 4.2 | Upload UI | Drag-drop, page range, format selector — all offline |
| 4.3 | Live preview | Show extracted text before download |
| 4.4 | SSE progress | Real-time page-by-page progress |
| 4.5 | Download | Serve generated output file |
| 4.6 | Track indicator | Show user which track was used (A/B/C per page) |

### Phase 5 — Deployment & Distribution

| # | Feature | Detail |
|---|---|---|
| 5.1 | npm package | `npm install -g ocr-extractor` → `ocr-extract` command |
| 5.2 | Firebase deploy config | `firebase.json` with Hosting + Cloud Functions (Track A/B only) |
| 5.3 | Docker | `Dockerfile` with Poppler for full Track C support |
| 5.4 | Electron (optional) | Desktop `.exe` with embedded Node.js runtime |
| 5.5 | Test suite | `vitest` for all modules |
| 5.6 | README + docs | Usage, deployment guides, troubleshooting |

---

## 7. What "Generic" Means — Not Just Dictionaries

The layout analyzer adapts to different document types:

| Document Type | Column Count | Structure | How tool handles it |
|---|---|---|---|
| **Dictionary** (your sample) | 2 columns (English ↔ Tamil) | Headwords + definitions | Detect 2-column, pair by y-coordinate |
| **Legal document** | 1 column | Sections, clauses, footnotes | Single-column flow, detect headings by font size |
| **Academic paper** | 1-2 columns | Abstract, body, references | Column detection, section headers |
| **Novel / prose** | 1 column | Paragraphs | Simple paragraph extraction |
| **Table-heavy doc** | Varies | Rows, cells | Grid detection from x/y positions |
| **Magazine / newspaper** | 2-3 columns | Mixed layout | Multi-column clustering |

The layout analyzer is **data-driven** (based on x,y coordinates), not hardcoded for dictionaries.

---

## 8. Firebase Deployment Detail

For **Track A/B only** (text-layer + digital PDFs — which covers TDL):

```
OCR-Extractor/
├── firebase.json
├── public/                    # Static web UI → Firebase Hosting CDN
│   ├── index.html
│   ├── style.css
│   └── app.js
└── functions/                 # Express API → Cloud Functions
    ├── package.json
    ├── index.ts
    └── src/
        ├── core/              # Text-layer extraction only
        └── writers/           # DOCX/TXT/MD/RTF generation
```

```json
// firebase.json
{
  "hosting": {
    "public": "public",
    "rewrites": [
      { "source": "/api/**", "function": "app" }
    ]
  },
  "functions": {
    "runtime": "nodejs18"
  }
}
```

> [!NOTE]
> **Firebase free tier (Spark)** won't work — Cloud Functions need **Blaze (pay-as-you-go)** plan. But cost is minimal — a few cents per month for occasional use. Track C (OCR) requires a VPS/Docker deployment.

---

## 9. Confirmed Decisions (from v2 comments)

| # | Decision | Your answer |
|---|---|---|
| D3 | Image preprocessing | ✅ **Sharp only** to start |
| D4 | Hybrid OCR mode | ✅ **Hybrid** — tesseract.js default + optional native binary |
| D5 | TypeScript strictness | ✅ **Strict mode** |
| D7 | Web framework | ✅ **Express** |

---

## 10. Remaining Questions

> [!IMPORTANT]
> Need your input on these before coding:

### Q1: What's your primary PDF source?

Understanding this determines which track to prioritize:

| Option | Track focus | Impact |
|---|---|---|
| A) **Mostly TDL-style PDFs** (text overlay already present) | Track A is 90% of work | Phase 1 alone gives you a working tool. OCR (Phase 2) can wait |
| B) **Mixed — some TDL, some raw scans, some images** | All tracks needed | Build all phases |
| C) **Mostly raw scans/photos without text overlay** | Track C is critical | OCR speed matters — consider Python for this case |

### Q2: Do you have the PDF files locally, or need to download from TDL?

| Option | Impact |
|---|---|
| A) **Already downloaded** — just need to extract text from local PDFs | Tool accepts local files only. Simpler. |
| B) **Need to download from TDL first** — tool should fetch from URL | Need a download feature. TDL may have download restrictions / require login. |
| C) **Both** — sometimes local, sometimes from URL | URL download as optional feature |

### Q3: Deployment priority?

| Option | What gets built |
|---|---|
| A) **Local only first** (CLI + localhost web) | Fastest to build. `npm start` and use. |
| B) **Firebase/cloud from day 1** | Need to structure as Cloud Function from start |
| C) **Desktop app (.exe)** | Electron packaging — most effort but easiest to share |

### Q4: Output format priority?

Which do you use most? This determines build order:

| Option | Build first |
|---|---|
| A) **DOCX** (Word document) | DOCX writer first |
| B) **TXT** (plain text for further processing) | TXT writer first (simplest) |
| C) **MD** (Markdown) | MD writer first |
| D) **All equally important** | Build TXT → DOCX → MD → RTF in order |

### Q5: Text overlay accuracy validation

For TDL PDFs — the existing OCR text overlay may have errors (common in Tamil OCR). Should the tool:

| Option | Detail |
|---|---|
| A) **Extract as-is** — whatever the PDF text layer says | Simplest. User reviews output manually. |
| B) **Show confidence/quality indicator** per page | Extract + warn about potentially bad pages |
| C) **Side-by-side preview** — show page image next to extracted text for comparison | Needs image rendering alongside text |

### Q6: How important is format/style preservation?

| Option | Detail | Effort |
|---|---|---|
| A) **Text content is enough** — don't care about bold/italic/columns | Much simpler. Just dump text. | Low |
| B) **Column structure matters** — keep English ↔ Tamil paired | Column detection needed | Medium |
| C) **Full formatting** — bold headwords, italic citations, proper indentation | Full layout analysis | High |

---

## 11. Risk Assessment (v3)

| Risk | Impact | Probability | Mitigation |
|---|---|---|---|
| TDL text overlay has OCR errors | Medium | Medium | Extract as-is; user reviews. Offer preview mode. |
| TDL text overlay lacks font metadata | Medium | High | Use positional heuristics instead of font flags |
| Column detection fails on complex layouts | Medium | Medium | Configurable threshold; fallback to single-column |
| Firebase Cloud Function hits timeout on large PDFs | High | Medium | Stream processing; limit to 50 pages per request; suggest local for large files |
| `node-poppler` Poppler install on user machines | Medium | Medium | Make Track C optional; Track A/B need zero system deps |
| Large PDFs (500+ pages) slow in browser upload | Low | Medium | Chunk upload; show progress |

---

## 12. Implementation Estimate (v3)

| Phase | Time | What it delivers |
|---|---|---|
| Phase 1 — Track A/B + TXT/DOCX | **3-4 hrs** | **Working tool for TDL PDFs** ← immediate value |
| Phase 2 — Track C (OCR) | 3-4 hrs | Support for raw scans/images |
| Phase 3 — CLI + all formats | 2-3 hrs | Full CLI, MD + RTF output |
| Phase 4 — Web UI | 2-3 hrs | Localhost web interface |
| Phase 5 — Deploy + distribute | 2-4 hrs | Firebase / Docker / npm package |
| **Total** | **~12-18 hrs** | Complete tool |

> [!TIP]
> **Phase 1 alone gives you a usable tool for TDL PDFs in ~3-4 hours.** Everything else builds on top.

---

**Status:** ⏸️ Awaiting answers to Q1–Q6, then implementation begins.
