# 🛫 Preflight Plan v4 (Final): OCR-Extractor

> Scanned PDF → OCR → Paired English/Tamil text → DOCX/TXT  
> **Stack:** Node.js / TypeScript · Local only · Offline  
> **Project:** `d:\VadivamaiRepo\OCR-Extractor`  
> **Date:** 2026-11-23

---

## 1. Scope Lock — Decisions Confirmed

| Decision | Answer |
|---|---|
| **Primary input** | Scanned PDFs (no text overlay) — **Track C (OCR)** is main path |
| **Language** | Node.js / TypeScript (2-3× slower OCR is acceptable) |
| **Deployment** | **Local only** — CLI + localhost web |
| **Output priority** | **DOCX first**, then TXT |
| **Entry pairing** | ✅ Critical — English ↔ Tamil **per entry** (two-column table or sequential) |
| **Output layout** | **Two-column table in DOCX** (preferred expectation) or **sequential per-entry** (interleaved). Never bulk-grouped! |
| **Bold/italic** | Optional — CLI flag `--preserve-styles` / UI checkbox |
| **Track A/B** | Auto-detected as bonus — not primary goal |
| **Cloud deploy** | ❌ Not now |
| **Confidence indicator** | Backlog |

---

## 2. The Core Problem: Entry Pairing & Layout Options

The input document has a two-column dictionary layout. The critical requirement is that English headwords and definitions must pair with their corresponding Tamil translation.

### ✅ Acceptable Output 1: Two-Column Table in DOCX (Preferred Expectation)
In Word DOCX, each paired entry is placed in a clean 2-column table row (Row = English Left, Tamil Right). This preserves the original look without column drift:

| English Column (Left) | Tamil Column (Right) |
|---|---|
| **Baby :**<br>n. 1. very young child, infant<br>2. a young animal<br>3. a babyish person<br><br>v. to treat as a child | கைக்குழந்தை<br>மகவு, மதலை<br>இளைய விலங்கு, கன்று, குஞ்சு, கூடி, பிள்ளை<br>குழந்தை மனத்தர்<br><br>குழந்தை போல் நடத்து |
| **baby boy :** | ஆண்குழந்தை |
| **baby food :** | குழந்தை உணவு |
| **baby girl :** | பெண்குழந்தை |

### ✅ Acceptable Output 2: Sequential Interleaved (TXT / Fallback)
English term and sub-definitions immediately followed by Tamil translation for each entry:

```
Baby:
  n. 1. very young child, infant
  2. a young animal
  3. a babyish person
கைக்குழந்தை
மகவு, மதலை
இளைய விலங்கு, கன்று, குஞ்சு, கூடி, பிள்ளை
குழந்தை மனத்தர்

  v. to treat as a child
குழந்தை போல் நடத்து

---

baby boy:
ஆண்குழந்தை

---

baby food:
குழந்தை உணவு

---

baby girl:
பெண்குழந்தை
```

### ❌ NOT Acceptable (Bulk-grouped)
Grouping all English entries first and then dumping all Tamil entries at the bottom or end of page is strictly prohibited:

```
Baby:
  n. 1. very young child, infant
  2. a young animal
  3. a babyish person
  v. to treat as a child
baby boy:
baby food:
baby girl:
---
கைக்குழந்தை
மகவு, மதலை
ஆண்குழந்தை
குழந்தை உணவு
பெண்குழந்தை
```

> [!IMPORTANT]
> **Entry pairing is the hardest algorithmic problem in this project.** OCR gives us text with x,y positions — we must match left-column English text blocks with right-column Tamil text blocks by their vertical (y) alignment.

---

## 3. Entry Pairing Algorithm

```mermaid
flowchart TD
    A["OCR output: list of text items\nwith {str, x, y, width, height}"] 
    --> B["Step 1: Separate into columns\nby x-coordinate clustering"]
    
    B --> C["Left column items\n(English — x < midpoint)"]
    B --> D["Right column items\n(Tamil — x ≥ midpoint)"]
    
    C --> E["Step 2: Group into entries\nby y-coordinate gaps"]
    D --> F["Step 2: Group into entries\nby y-coordinate gaps"]
    
    E --> G["Step 3: Pair entries\nby y-overlap matching"]
    F --> G
    
    G --> H["Paired entries:\nEnglish block ↔ Tamil block"]
    
    H --> I["Step 4: Serialize\nEnglish text, then Tamil text\nper entry — interleaved"]
```

### How pairing works

```
Page scan (what OCR sees):
┌─────────────────────┬─────────────────────────┐
│ Baby :              │ கைக்குழந்தை              │  ← y ≈ 50
│  n. 1. very young   │ மகவு, மதலை              │  ← y ≈ 70
│     child, infant   │                         │  ← y ≈ 90
│  2. a young animal  │ இளைய விலங்கு...          │  ← y ≈ 110
│                     │                         │
│ baby boy :          │ ஆண்குழந்தை              │  ← y ≈ 160
│                     │                         │
│ baby food :         │ குழந்தை உணவு            │  ← y ≈ 200
└─────────────────────┴─────────────────────────┘

Step 1: Split by x → Left column, Right column
Step 2: Group by y-gaps → Entry blocks
Step 3: Pair by y-overlap:
  - Left[y:50-110] ↔ Right[y:50-110]  → "Baby" entry
  - Left[y:160]    ↔ Right[y:160]      → "baby boy" entry
  - Left[y:200]    ↔ Right[y:200]      → "baby food" entry
```

---

## 4. Pipeline

```mermaid
flowchart LR
    subgraph Input
        PDF["Scanned PDF"]
        IMG["Image files\n(JPG/PNG/TIFF)"]
    end

    subgraph Core["Core Pipeline"]
        PR["Page Range\nParser"]
        P2I["PDF → Images\n(node-poppler\n@ 300 DPI)"]
        PRE["Preprocessing\n(Sharp:\ngrayscale,\nnormalize,\nsharpen)"]
        OCR["Tesseract.js\neng+tam\nHOCR output"]
        COL["Column\nSplitter"]
        PAIR["Entry\nPairer"]
    end

    subgraph Output
        SER["Serializer\n(interleave\nEng↔Tamil)"]
        DOCX["DOCX Writer"]
        TXT["TXT Writer"]
    end

    PDF --> PR --> P2I --> PRE
    IMG --> PRE
    PRE --> OCR --> COL --> PAIR --> SER
    SER --> DOCX
    SER --> TXT
```

---

## 5. Technology Stack (Final)

| Layer | Library | Purpose |
|---|---|---|
| **PDF → Images** | `node-poppler` | Convert scanned PDF pages to PNG for OCR |
| **Image preprocessing** | `sharp` | Grayscale, normalize, sharpen, threshold |
| **OCR** | `tesseract.js` v5 | OCR with `eng+tam`, HOCR output for positions |
| **DOCX output** | `docx` npm | Generate Word docs with optional formatting |
| **CLI** | `commander` + `ora` + `chalk` | CLI interface with progress |
| **Web server** | `express` + `multer` | Local web UI |
| **Testing** | `vitest` | Unit tests |
| **Build** | `typescript` + `tsx` | Compile + dev runner |

### System dependencies

| Dep | Required for | Install |
|---|---|---|
| **Node.js 18+** | Everything | nodejs.org |
| **Poppler** | PDF → Image (Track C with PDFs) | Windows: poppler-windows binary; Linux: `apt install poppler-utils` |

> [!NOTE]
> **Poppler is the only system binary.** tesseract.js bundles OCR engine as WASM — no Tesseract binary needed. For image-only input (JPG/PNG), Poppler isn't needed either.

---

## 6. Project Structure

```
OCR-Extractor/
├── src/
│   ├── index.ts                    # Main exports
│   ├── cli.ts                      # Commander.js CLI entry
│   ├── server.ts                   # Express local web server
│   │
│   ├── core/
│   │   ├── pipeline.ts             # Orchestrates full extraction flow
│   │   ├── page-range.ts           # Parse "1-5,8,10-15" → number[]
│   │   ├── pdf-to-image.ts         # node-poppler: PDF page → PNG
│   │   ├── preprocessor.ts         # Sharp: grayscale → normalize → sharpen
│   │   ├── ocr-engine.ts           # tesseract.js: image → HOCR text items
│   │   ├── column-splitter.ts      # X-coordinate clustering → left/right
│   │   ├── entry-pairer.ts         # Y-overlap matching → paired entries
│   │   └── track-detector.ts       # Auto-detect: has text layer? → skip OCR
│   │
│   ├── writers/
│   │   ├── docx-writer.ts          # docx npm: paired entries → .docx
│   │   └── txt-writer.ts           # Plain text: paired entries → .txt
│   │
│   └── types/
│       └── index.ts                # Shared types: TextItem, Entry, PairedEntry
│
├── web/
│   └── public/
│       ├── index.html              # Upload + settings + preview + download
│       ├── style.css               # Offline — no CDN
│       └── app.js                  # Drag-drop, progress, fetch API calls
│
├── tessdata/                       # Pre-bundled for offline OCR
│   ├── eng.traineddata.gz          # ~4 MB
│   └── tam.traineddata.gz          # ~2 MB
│
├── tests/
│   ├── page-range.test.ts
│   ├── column-splitter.test.ts
│   ├── entry-pairer.test.ts
│   ├── writers.test.ts
│   └── fixtures/
│       ├── sample-scan.pdf         # Test scanned PDF
│       └── sample-page.jpg         # Test image
│
├── package.json
├── tsconfig.json
└── README.md
```

---

## 7. Core Types

```typescript
// types/index.ts

/** Raw text item from OCR (HOCR) or pdf.js-extract */
interface TextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  confidence?: number;    // OCR confidence 0-100
  font?: string;          // Font name (if available)
  fontSize?: number;
  isBold?: boolean;       // Detected or heuristic
  isItalic?: boolean;
}

/** A group of text items forming one logical block */
interface TextBlock {
  items: TextItem[];
  column: 'left' | 'right';
  yStart: number;         // Top of block
  yEnd: number;           // Bottom of block
  text: string;           // Joined text
}

/** A paired dictionary entry */
interface PairedEntry {
  english: TextBlock;     // Left column content
  tamil: TextBlock;       // Right column content
  pageNumber: number;
}

/** Extraction options */
interface ExtractOptions {
  pages: string;          // "all" | "1-5" | "3,7,10-15"
  format: 'docx' | 'txt';
  lang: string;           // "eng+tam"
  dpi: number;            // 300 default
  preserveStyles: boolean; // Bold/italic optional
  forceOcr: boolean;      // Force OCR even if text layer exists
  output?: string;        // Output file path
}
```

---

## 8. CLI Design (Final)

```
Usage: ocr-extract [options] <input>

Extract text from scanned PDFs/images with English+Tamil OCR

Arguments:
  input                        PDF or image file path

Options:
  -p, --pages <range>          Page range: "all", "1-5", "3,7,10-15"
                               [default: "all"]
  -f, --format <type>          Output format: docx, txt
                               [default: "docx"]
  -o, --output <path>          Output file path
                               [default: <input>_extracted.<format>]
  -l, --lang <codes>           OCR languages [default: "eng+tam"]
  --dpi <number>               DPI for PDF→image [default: 300]
  --preserve-styles            Extract bold/italic formatting
  --force-ocr                  Force OCR even on text-layer PDFs
  --no-preprocess              Skip image preprocessing
  -v, --verbose                Show detailed logs
  -V, --version                Show version
  -h, --help                   Show help

Examples:
  ocr-extract dictionary.pdf -p 1-50 -f docx
  ocr-extract dictionary.pdf -p 10-20 -f txt --preserve-styles
  ocr-extract scan_page.jpg -f docx
  ocr-extract dictionary.pdf --dpi 600 -v
```

---

## 9. Web UI Design

```
┌─────────────────────────────────────────────────┐
│  📄 OCR Extractor                  localhost:3000│
├─────────────────────────────────────────────────┤
│                                                 │
│  ┌───────────────────────────────────────────┐  │
│  │                                           │  │
│  │     📁 Drop PDF or Image here             │  │
│  │        or click to browse                 │  │
│  │                                           │  │
│  │     Accepts: PDF, JPG, PNG, TIFF, BMP     │  │
│  └───────────────────────────────────────────┘  │
│                                                 │
│  ┌─ Settings ──────────────────────────────────┐│
│  │ Pages:    [___all______]                    ││
│  │ Format:   (•) DOCX  ( ) TXT                ││
│  │ Language: [eng+tam ▾]                       ││
│  │ DPI:      [300]                             ││
│  │ ☐ Preserve bold/italic styles               ││
│  │ ☐ Force OCR (ignore text layer if present)  ││
│  └─────────────────────────────────────────────┘│
│                                                 │
│  [ 🚀 Extract ]                                 │
│                                                 │
│  ┌─ Progress ──────────────────────────────────┐│
│  │ ██████████░░░░░░░░░░  Page 5/20  (25%)     ││
│  │ Track: OCR (scanned, no text layer)         ││
│  └─────────────────────────────────────────────┘│
│                                                 │
│  ┌─ Preview ───────────────────────────────────┐│
│  │                                             ││
│  │ Baby:                                       ││
│  │   n. 1. very young child, infant            ││
│  │   2. a young animal                         ││
│  │ கைக்குழந்தை                                 ││
│  │ மகவு, மதலை                                  ││
│  │                                             ││
│  │ baby boy:                                   ││
│  │ ஆண்குழந்தை                                  ││
│  │ ...                                         ││
│  └─────────────────────────────────────────────┘│
│                                                 │
│  [ ⬇️ Download dictionary_extracted.docx ]       │
└─────────────────────────────────────────────────┘
```

---

## 10. DOCX Output Format

### Mode A: Two-Column Table (Default & Recommended)
Using `docx` npm's `Table`, `TableRow`, and `TableCell`:
- Left cell: English headword + definition text.
- Right cell: Tamil definition / translation text.
- Clean invisible or light borders to keep entries cleanly aligned.

```
+------------------------------------+------------------------------------+
| Baby:                              | கைக்குழந்தை                        |
|   n. 1. very young child, infant   | மகவு, மதலை                         |
|   2. a young animal                | இளைய விலங்கு, கன்று, குஞ்சு...     |
|   v. to treat as a child           | குழந்தை போல் நடத்து                 |
+------------------------------------+------------------------------------+
| baby boy:                          | ஆண்குழந்தை                         |
+------------------------------------+------------------------------------+
| baby food:                         | குழந்தை உணவு                       |
+------------------------------------+------------------------------------+
```

### Mode B: Sequential (CLI flag `--layout sequential`)
Each entry output as paragraphs separated by horizontal dividers or blank space.

### With `--preserve-styles`
Applies to either table or sequential mode:
- **Baby:** → bold `TextRun`
- *n.* → italic `TextRun`
- *(S. 14(3) HA & MA)* → italic `TextRun`

Detection heuristic for styles:
- **Bold**: text at left margin ending with `:` and followed by definition text
- **Italic**: text matching patterns like `n.`, `v.`, `a.`, or in parentheses with `S.`, `Art.`

---

## 11. TXT Output Format

```
=== Page 1 ===

Baby:
  n. 1. very young child, infant
  2. a young animal
  3. a babyish person
கைக்குழந்தை
மகவு, மதலை
இளைய விலங்கு, கன்று, குஞ்சு, கூடி, பிள்ளை
குழந்தை மனத்தர்
  v. to treat as a child
குழந்தை போல் நடத்து

---

baby boy:
ஆண்குழந்தை

---

baby food:
குழந்தை உணவு

=== Page 2 ===
...
```

---

## 12. Implementation Phases

### Phase 1 — OCR Engine + Entry Pairing (MVP)

**Goal:** PDF in → paired English/Tamil text out → TXT file

| # | Module | What it does | Est. |
|---|---|---|---|
| 1.1 | `page-range.ts` | Parse `"1-5,8,10-15"` → `number[]`, validate | 20 min |
| 1.2 | `pdf-to-image.ts` | `node-poppler` → convert PDF pages to PNG at DPI | 30 min |
| 1.3 | `preprocessor.ts` | Sharp: grayscale → normalize → sharpen | 30 min |
| 1.4 | `ocr-engine.ts` | tesseract.js worker, local tessdata, HOCR parse → `TextItem[]` | 1 hr |
| 1.5 | `column-splitter.ts` | X-coordinate gap analysis → left/right column classification | 45 min |
| 1.6 | `entry-pairer.ts` | Y-overlap matching → `PairedEntry[]` | 1 hr |
| 1.7 | `txt-writer.ts` | Serialize paired entries → `.txt` | 20 min |
| 1.8 | `pipeline.ts` | Orchestrate: PDF → images → preprocess → OCR → split → pair → write | 30 min |
| | | **Phase 1 subtotal** | **~5 hrs** |

**Deliverable:** `npx tsx src/cli.ts dictionary.pdf -f txt` → working paired output

### Phase 2 — DOCX + CLI

| # | Module | What it does | Est. |
|---|---|---|---|
| 2.1 | `docx-writer.ts` | `docx` npm: entries → paragraphs, optional bold/italic | 1 hr |
| 2.2 | `cli.ts` | Commander.js: all flags, progress bar, error handling | 1 hr |
| 2.3 | `track-detector.ts` | Auto-detect text layer → skip OCR if present (bonus) | 30 min |
| 2.4 | Style detection | Heuristic bold/italic detection (optional flag) | 45 min |
| | | **Phase 2 subtotal** | **~3.5 hrs** |

**Deliverable:** Full CLI: `ocr-extract dictionary.pdf -p 1-50 -f docx`

### Phase 3 — Web UI

| # | Module | What it does | Est. |
|---|---|---|---|
| 3.1 | `server.ts` | Express: upload endpoint, extraction API, file download | 1 hr |
| 3.2 | `index.html` | Drag-drop, settings form, all CSS/JS bundled | 1.5 hrs |
| 3.3 | SSE progress | Real-time page progress via Server-Sent Events | 30 min |
| 3.4 | Preview pane | Show extracted text before download | 30 min |
| | | **Phase 3 subtotal** | **~3.5 hrs** |

**Deliverable:** `npm start` → `localhost:3000` → upload PDF → download DOCX

### Phase 4 — Polish

| # | Task | Est. |
|---|---|---|
| 4.1 | Tests (vitest) — pairer, splitter, writers | 1 hr |
| 4.2 | npm `bin` setup → global `ocr-extract` command | 20 min |
| 4.3 | README with usage, install guide, examples | 30 min |
| 4.4 | Error handling, edge cases, logging | 30 min |
| | **Phase 4 subtotal** | **~2.5 hrs** |

---

## 13. Timeline

```mermaid
flowchart LR
    P1["Phase 1\nOCR + Pairing\n+ TXT output\n~5 hrs"]
    P2["Phase 2\nDOCX + CLI\n~3.5 hrs"]
    P3["Phase 3\nWeb UI\n~3.5 hrs"]
    P4["Phase 4\nPolish\n~2.5 hrs"]
    
    P1 -->|"✅ Usable tool"| P2
    P2 -->|"✅ Full CLI"| P3
    P3 -->|"✅ Web UI"| P4
    P4 -->|"✅ Production ready"| DONE["Done"]
    
    style P1 fill:#d4edda,stroke:#155724
```

| | Estimate |
|---|---|
| **Phase 1 (MVP)** | ~5 hrs |
| **Phase 2 (DOCX + CLI)** | ~3.5 hrs |
| **Phase 3 (Web UI)** | ~3.5 hrs |
| **Phase 4 (Polish)** | ~2.5 hrs |
| **Total** | **~14.5 hrs** |

---

## 14. npm Scripts

```json
{
  "name": "ocr-extractor",
  "version": "1.0.0",
  "bin": {
    "ocr-extract": "./dist/cli.js"
  },
  "scripts": {
    "dev": "tsx src/server.ts",
    "dev:cli": "tsx src/cli.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

**Usage during dev:**
```bash
# CLI
npx tsx src/cli.ts dictionary.pdf -p 1-10 -f docx

# Web
npm run dev  →  open localhost:3000
```

**After build:**
```bash
# Global install
npm install -g .
ocr-extract dictionary.pdf -f docx

# Web
npm start  →  open localhost:3000
```

---

## 15. Setup Script (first-time)

```bash
# 1. Clone / navigate
cd d:\VadivamaiRepo\OCR-Extractor

# 2. Install Node dependencies
npm install

# 3. Download tessdata (one-time, included in postinstall)
# eng.traineddata.gz + tam.traineddata.gz → tessdata/

# 4. Install Poppler (Windows — one-time)
# Download from: github.com/oschwartz10612/poppler-windows
# Extract to: C:\poppler\  (or any folder)
# Add C:\poppler\Library\bin to system PATH

# 5. Verify
npx tsx src/cli.ts --version
```

---

## 16. Risk Assessment (Final)

| Risk | Impact | Mitigation |
|---|---|---|
| **Entry pairing accuracy** — y-overlap may misalign when entries span different heights | High | Configurable y-tolerance; fallback to nearest-neighbor matching; visual preview for validation |
| **Tamil OCR accuracy** on degraded scans | High | Sharp preprocessing helps; `--dpi 600` for bad scans; manual review of output |
| **Poppler install on Windows** | Medium | Clear README instructions; offer `pdf-to-img` pure-JS fallback (lower quality) |
| **Mixed-layout pages** (title pages, indices, non-dictionary content) | Medium | Detect non-columnar pages → fall back to single-column sequential output |
| **Large PDFs (162 pages) → long OCR time** | Low | Progress bar shows ETA; ~8-16 min at 300 DPI is acceptable per your confirmation |

---

## 17. Success Criteria

- [ ] Extract English + Tamil text from scanned dictionary PDF
- [ ] Pair entries correctly: each English term immediately followed by its Tamil translation
- [ ] Page range selection works (`1-5`, `3,7,10`, `all`)
- [ ] DOCX output opens correctly in Microsoft Word / LibreOffice
- [ ] TXT output is clean, readable, properly paired
- [ ] CLI processes 20-page scanned PDF in <3 minutes at 300 DPI
- [ ] Web UI on localhost: upload → progress → preview → download
- [ ] `--preserve-styles` flag correctly detects bold headwords (when enabled)
- [ ] Works on Windows 10/11 with Node.js 18+

---

**Status:** ⏸️ Ready for your approval → then implementation starts at Phase 1.
