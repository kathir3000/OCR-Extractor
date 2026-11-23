# 🛫 Preflight Plan: OCR-Extractor

> Offline PDF/Image → Text extraction tool with format-preserving output  
> **Project:** `d:\VadivamaiRepo\OCR-Extractor`  
> **Date:** 2026-11-22

---

## 1. Document Analysis (from screenshots)

````carousel
![Page 1 — English-Tamil Dictionary, Letter B](/C:/Users/kathi/.gemini/antigravity/brain/1a22e74a-66da-4461-b505-4e6f6c9434f8/.user_uploaded/media_1795339555861_3f3007ca.jpg)
<!-- slide -->
![Page 2 — Continuation, "BAD" section](/C:/Users/kathi/.gemini/antigravity/brain/1a22e74a-66da-4461-b505-4e6f6c9434f8/.user_uploaded/media_1795339578643_2a53ea43.jpg)
````

### Key observations from the sample

| Characteristic | Detail |
|---|---|
| **Layout** | Two-column: English (left) ↔ Tamil (right) |
| **Script** | Bilingual — Latin + Tamil Unicode |
| **Structure** | Dictionary entries: bold headwords, numbered sub-definitions, italicized references |
| **Formatting** | Bold terms, italic case citations *(S. 14(3) HA & MA)*, indented lists |
| **Complexity** | Scanned print — not a digitally-born PDF (needs OCR) |

---

## 2. Problem Statement

Build an **offline** tool (no AI/LLM dependency) that:

1. Accepts **PDF** or **image** files (JPG, PNG, TIFF, BMP)
2. Lets user specify **page range** (e.g., `1-5`, `3,7,10-15`, or `all`)
3. **Extracts text** using OCR (for scanned docs) or direct extraction (for digital PDFs)
4. Preserves **original formatting** as closely as possible (bold, italic, layout, columns)
5. Outputs to **DOCX**, **TXT**, **MD**, or **RTF** (user choice)
6. Works via **both CLI and Web UI**

---

## 3. Two-Track Extraction Strategy

```mermaid
flowchart TD
    A["Input: PDF or Image"] --> B{"Is PDF digitally born?"}
    B -->|Yes — has text layer| C["Track 1: Direct Text Extraction\n(PyMuPDF / pdfplumber)"]
    B -->|No — scanned/image| D["Track 2: OCR Pipeline\n(Tesseract OCR)"]
    C --> E["Format Reconstruction"]
    D --> E
    E --> F{"Output Format?"}
    F -->|DOCX| G["python-docx"]
    F -->|TXT| H["Plain text"]
    F -->|MD| I["Markdown"]
    F -->|RTF| J["PyRTF3 / raw RTF"]
```

> [!IMPORTANT]
> **Digital PDF path** (Track 1) extracts text directly — fast, lossless. **Scanned PDF / image path** (Track 2) runs Tesseract OCR with Tamil+English language packs. Auto-detect which track to use per page.

---

## 4. Technology Stack

| Layer | Library / Tool | Purpose | Offline? |
|---|---|---|---|
| **PDF parsing** | `PyMuPDF` (fitz) | Extract text, fonts, positions from digital PDFs | ✅ |
| **PDF fallback** | `pdfplumber` | Table/column-aware text extraction | ✅ |
| **OCR engine** | `Tesseract OCR` (v5.x) | OCR for scanned pages/images | ✅ |
| **OCR Python binding** | `pytesseract` | Python wrapper for Tesseract | ✅ |
| **Image processing** | `Pillow`, `opencv-python` | Pre-process images before OCR (deskew, denoise, binarize) | ✅ |
| **PDF → Image** | `pdf2image` (poppler) | Convert PDF pages to images for OCR track | ✅ |
| **Tamil support** | Tesseract `tam` lang pack | Tamil script recognition | ✅ |
| **DOCX output** | `python-docx` | Generate .docx with formatting | ✅ |
| **RTF output** | `PyRTF3` or raw RTF writer | Generate .rtf files | ✅ |
| **MD output** | String formatting | Generate markdown | ✅ |
| **TXT output** | Plain write | Simple text dump | ✅ |
| **Web UI** | `Flask` + vanilla HTML/JS | Local web server, no CDN deps | ✅ |
| **CLI** | `click` or `argparse` | Command-line interface | ✅ |

> [!NOTE]
> **Zero cloud/AI dependency.** Tesseract is a traditional OCR engine — runs entirely on CPU, no model downloads at runtime. Language packs installed once at setup time.

---

## 5. Architecture

```mermaid
flowchart LR
    subgraph Input["📄 Input Layer"]
        CLI["CLI\n(click/argparse)"]
        WEB["Web UI\n(Flask)"]
    end

    subgraph Core["⚙️ Core Engine"]
        DET["Auto-Detect\nDigital vs Scanned"]
        EXT_D["Digital Extractor\n(PyMuPDF)"]
        EXT_O["OCR Extractor\n(Tesseract)"]
        PRE["Image Preprocessor\n(OpenCV)"]
        FMT["Format Reconstructor\n(layout → structure)"]
    end

    subgraph Output["📤 Output Layer"]
        DOCX["DOCX Writer"]
        TXT["TXT Writer"]
        MD["MD Writer"]
        RTF["RTF Writer"]
    end

    CLI --> DET
    WEB --> DET
    DET -->|digital| EXT_D
    DET -->|scanned| PRE --> EXT_O
    EXT_D --> FMT
    EXT_O --> FMT
    FMT --> DOCX
    FMT --> TXT
    FMT --> MD
    FMT --> RTF
```

---

## 6. Project Structure

```
OCR-Extractor/
├── ocr_extractor/                # Main Python package
│   ├── __init__.py
│   ├── cli.py                    # CLI entry point (click)
│   ├── app.py                    # Flask web app
│   ├── core/
│   │   ├── __init__.py
│   │   ├── detector.py           # Digital vs scanned detection
│   │   ├── digital_extractor.py  # PyMuPDF-based extraction
│   │   ├── ocr_extractor.py      # Tesseract-based extraction
│   │   ├── preprocessor.py       # Image cleanup (deskew, denoise, binarize)
│   │   └── formatter.py          # Layout reconstruction (columns, structure)
│   ├── writers/
│   │   ├── __init__.py
│   │   ├── docx_writer.py
│   │   ├── txt_writer.py
│   │   ├── md_writer.py
│   │   └── rtf_writer.py
│   └── utils/
│       ├── __init__.py
│       ├── page_range.py         # Parse "1-5,8,10-15" → list
│       └── config.py             # Defaults, Tesseract path, lang config
├── web/
│   ├── templates/
│   │   └── index.html            # Upload form + settings + download
│   └── static/
│       ├── style.css
│       └── app.js                # Drag-drop, progress, download handling
├── tests/
│   ├── test_detector.py
│   ├── test_extractors.py
│   ├── test_writers.py
│   └── fixtures/                 # Sample PDFs/images for testing
├── requirements.txt
├── setup.py / pyproject.toml
├── README.md
└── LICENSE
```

---

## 7. Feature Breakdown by Phase

### Phase 1 — Core Engine (MVP)

| # | Feature | Detail |
|---|---|---|
| 1.1 | **Page range parser** | Accept `all`, `1-5`, `3,7,10-15` — validate against actual page count |
| 1.2 | **Digital vs scanned detection** | Check if page has extractable text (char count threshold per page) |
| 1.3 | **Digital text extraction** | PyMuPDF: extract text blocks with position, font name, size, bold/italic flags |
| 1.4 | **Image preprocessing** | Grayscale → Otsu binarization → deskew → denoise (OpenCV) |
| 1.5 | **OCR extraction** | Tesseract with `eng+tam` langs, HOCR output for position data |
| 1.6 | **Column detection** | Analyze x-coordinates of text blocks, cluster into columns (left/right) |
| 1.7 | **TXT writer** | Plain text, columns separated by tab or `|` delimiter |

### Phase 2 — Rich Output Formats

| # | Feature | Detail |
|---|---|---|
| 2.1 | **DOCX writer** | Two-column table or section layout, bold headwords, italic refs |
| 2.2 | **MD writer** | Headword as `**bold**`, sub-items as numbered lists, columns as table |
| 2.3 | **RTF writer** | Formatted RTF with font styles preserved |
| 2.4 | **Format auto-mapping** | Map font attributes (bold → `**`, size → heading level) |

### Phase 3 — CLI Interface

| # | Feature | Detail |
|---|---|---|
| 3.1 | **CLI entry point** | `ocr-extract input.pdf -p 1-10 -o output.docx -f docx` |
| 3.2 | **Batch mode** | Process multiple files: `ocr-extract *.pdf -f md` |
| 3.3 | **Progress bar** | `tqdm` progress per page |
| 3.4 | **Verbose/debug mode** | `-v` flag for detailed logging |
| 3.5 | **Language selection** | `--lang eng+tam` (default: eng+tam based on doc) |

### Phase 4 — Web UI

| # | Feature | Detail |
|---|---|---|
| 4.1 | **Upload page** | Drag-drop zone for PDF/images, all assets bundled (no CDN) |
| 4.2 | **Settings panel** | Page range input, output format dropdown, language selection |
| 4.3 | **Preview** | Show extracted text in-browser before download |
| 4.4 | **Download** | Generate and serve output file |
| 4.5 | **Multi-page image upload** | Accept multiple images as one "document" |
| 4.6 | **Progress feedback** | Real-time progress via SSE or polling |

### Phase 5 — Polish

| # | Feature | Detail |
|---|---|---|
| 5.1 | **Installer/setup script** | Auto-install Tesseract + lang packs (Windows/Linux/Mac) |
| 5.2 | **Docker support** | `Dockerfile` for one-command run (optional) |
| 5.3 | **Test suite** | Unit tests for each module with sample fixtures |
| 5.4 | **README** | Full usage docs, examples, troubleshooting |

---

## 8. CLI Interface Design

```
Usage: ocr-extract [OPTIONS] INPUT_FILE

Options:
  -p, --pages TEXT        Page range (e.g., "1-5", "3,7,10-15", "all")
                          [default: all]
  -f, --format TEXT       Output format: docx, txt, md, rtf
                          [default: txt]
  -o, --output PATH       Output file path
                          [default: <input_name>_extracted.<format>]
  -l, --lang TEXT         Tesseract languages (e.g., "eng+tam")
                          [default: eng+tam]
  --dpi INT               DPI for PDF→image conversion [default: 300]
  --no-preprocess         Skip image preprocessing
  --force-ocr             Force OCR even on digital PDFs
  -v, --verbose           Verbose output
  --batch                 Process all matching files in directory
  -h, --help              Show this help
```

**Examples:**
```bash
# Basic extraction
ocr-extract legal_dictionary.pdf -p 1-50 -f docx

# Image input
ocr-extract scan_page.jpg -f md

# Batch processing
ocr-extract ./scans/*.pdf -f txt --batch

# Force OCR with custom DPI
ocr-extract mixed_doc.pdf --force-ocr --dpi 600 -f docx
```

---

## 9. Web UI Wireframe

```
┌──────────────────────────────────────────────────┐
│  📄 OCR Extractor                    [localhost]  │
├──────────────────────────────────────────────────┤
│                                                  │
│  ┌────────────────────────────────────────────┐  │
│  │                                            │  │
│  │     📁 Drop PDF or Image here              │  │
│  │        or click to browse                  │  │
│  │                                            │  │
│  └────────────────────────────────────────────┘  │
│                                                  │
│  Pages: [___all___]    Format: [DOCX ▾]          │
│  Language: [eng+tam ▾]  DPI: [300]               │
│  ☑ Auto-detect digital/scanned                   │
│  ☐ Force OCR on all pages                        │
│                                                  │
│  [ 🚀 Extract ]                                  │
│                                                  │
│  ┌────────────────────────────────────────────┐  │
│  │ Preview:                                   │  │
│  │ Baby :              கைக்குழந்தை             │  │
│  │  n. 1. very young   மகவு, மதலை              │  │
│  │     child, infant                           │  │
│  │  ...                                        │  │
│  └────────────────────────────────────────────┘  │
│                                                  │
│  [ ⬇️ Download output.docx ]                     │
└──────────────────────────────────────────────────┘
```

---

## 10. Format-Preservation Strategy

This is the hardest part — especially for the bilingual two-column dictionary layout.

### For Digital PDFs (PyMuPDF):
1. Extract text **blocks** with bounding boxes `(x0, y0, x1, y1)`
2. Extract **font metadata** per span: name, size, bold flag, italic flag
3. **Cluster columns** by x-coordinate gap analysis (gap > threshold → new column)
4. **Sort blocks** top-to-bottom within each column
5. Map font properties → output formatting (bold headword, italic citation)

### For Scanned PDFs/Images (Tesseract HOCR):
1. Run Tesseract with `--oem 3 --psm 6` (uniform block) or `--psm 3` (auto) + HOCR output
2. Parse HOCR XML for word bounding boxes + confidence scores
3. Same column-clustering logic as digital path
4. Font style detection limited — rely on heuristics:
   - **Bold**: words at left margin with `:` suffix → likely headwords
   - **Italic**: text in parentheses matching pattern `(S. NN...)` → likely citations

### Column Reconstruction Logic:
```
Page width analysis:
├── Calculate x-midpoint of page
├── Blocks with x_center < midpoint → Left column (English)
├── Blocks with x_center ≥ midpoint → Right column (Tamil)
└── Pair rows by y-coordinate proximity
```

> [!WARNING]
> **Known limitations for scanned docs:**
> - Bold/italic detection is heuristic-based, not guaranteed
> - Tamil OCR accuracy depends on print quality and Tesseract's `tam` training data
> - Very tight column spacing may cause merge artifacts
> - Handwritten annotations will be missed

---

## 11. Output Format Details

### DOCX Output
- **Two-column table**: English | Tamil per entry
- Bold headwords as `Run(bold=True)`
- Italic citations
- Numbered sub-definitions as proper lists
- Page headers ("B", "BAD") as `Heading 2`

### Markdown Output
```markdown
## B

**Baby :**  |  கைக்குழந்தை
*n.* 1. very young child, infant  |  மகவு, மதலை
   2. a young animal  |  இளைய விலங்கு, கன்று, குஞ்சு...
```

### TXT Output
- Tab-separated columns or fixed-width alignment
- Simple indentation for sub-entries

### RTF Output
- RTF control words for bold (`\b`), italic (`\i`)
- Two-column layout via RTF table or tab stops

---

## 12. Prerequisites & Dependencies

### System-level (one-time install):
- **Python 3.9+**
- **Tesseract OCR 5.x** — [UB Mannheim Windows installer](https://github.com/UB-Mannheim/tesseract/wiki)
- **Tesseract language packs**: `eng`, `tam` (Tamil)
- **Poppler** (for `pdf2image`) — [Windows binary](https://github.com/oschwartz10612/poppler-windows)

### Python packages:
```
PyMuPDF>=1.23.0        # PDF parsing
pdfplumber>=0.10.0     # Fallback PDF extraction
pytesseract>=0.3.10    # Tesseract wrapper
pdf2image>=1.16.0      # PDF → images
Pillow>=10.0.0         # Image handling
opencv-python>=4.8.0   # Image preprocessing
python-docx>=1.0.0     # DOCX output
click>=8.1.0           # CLI framework
Flask>=3.0.0           # Web UI
tqdm>=4.65.0           # Progress bars
```

---

## 13. Tamil OCR Specific Considerations

| Concern | Mitigation |
|---|---|
| Tamil Unicode rendering | Tesseract `tam` traineddata handles Unicode output natively |
| Mixed English + Tamil | Use `eng+tam` combined language mode — Tesseract handles bilingual |
| Tamil character joining (ligatures) | Tesseract 5.x LSTM engine handles Tamil ligatures well |
| Print quality impact | OpenCV preprocessing (binarize, sharpen) improves accuracy significantly |
| Validation | Spot-check output — Tamil has 247 character combinations; visual comparison needed |

---

## 14. Open Design Decisions

> [!IMPORTANT]
> These need your input before coding starts.

| # | Decision | Options | Recommendation |
|---|---|---|---|
| **D1** | Primary interface focus? | CLI-first → Web later, or build both together | **CLI-first** — faster to iterate, Web wraps same core |
| **D2** | Column output strategy for DOCX? | A) Two-column Word table, B) Side-by-side text with tabs, C) Interleaved (English → Tamil per entry) | **A) Table** — cleanest for dictionary format |
| **D3** | Handle pages with no detectable text? | A) Skip with warning, B) Force OCR, C) Ask user | **B) Force OCR** — most practical for mixed PDFs |
| **D4** | Web UI framework? | A) Flask (simple, proven), B) FastAPI (async), C) Streamlit (quick but heavy) | **A) Flask** — lightweight, offline-friendly, no JS framework deps |
| **D5** | Package distribution? | A) `pip install` from local, B) Standalone `.exe` (PyInstaller), C) Docker | **A) pip install** initially, B later if needed |
| **D6** | Default output format? | DOCX, TXT, MD | **DOCX** — closest to original formatting |
| **D7** | Confidence threshold for OCR? | Show low-confidence words highlighted, or silently include | **Silently include** — log confidence to verbose mode |
| **D8** | Should tool name be `ocr-extract` or `ocr-extractor`? | Short vs descriptive | Your call — `ocr-extract` cleaner for CLI |

---

## 15. Risk Assessment

| Risk | Impact | Probability | Mitigation |
|---|---|---|---|
| Tamil OCR accuracy low on degraded scans | High | Medium | Aggressive image preprocessing, allow DPI override, manual review |
| Column detection fails on complex layouts | High | Medium | Configurable column gap threshold, fallback to single-column |
| Tesseract Windows install complexity | Medium | Medium | Provide setup script + README with screenshots |
| Large PDFs (500+ pages) slow | Medium | Low | Per-page progress, consider multiprocessing pool |
| Font detection unreliable in scanned docs | Medium | High | Heuristic rules (position + pattern matching), accept imperfect |

---

## 16. Implementation Order & Estimates

```mermaid
flowchart LR
    P1["Phase 1\nCore Engine\n~3-4 hrs"] --> P2["Phase 2\nRich Output\n~2-3 hrs"]
    P2 --> P3["Phase 3\nCLI\n~1-2 hrs"]
    P3 --> P4["Phase 4\nWeb UI\n~2-3 hrs"]
    P4 --> P5["Phase 5\nPolish\n~1-2 hrs"]
```

| Phase | Est. Time | Deliverable |
|---|---|---|
| Phase 1 | 3-4 hrs | Working extraction pipeline, TXT output |
| Phase 2 | 2-3 hrs | DOCX + MD + RTF writers with formatting |
| Phase 3 | 1-2 hrs | Full CLI with all options |
| Phase 4 | 2-3 hrs | Local Flask web UI |
| Phase 5 | 1-2 hrs | Tests, docs, setup script |
| **Total** | **~10-14 hrs** | Complete tool |

---

## 17. Success Criteria

- [ ] Extract English + Tamil text from provided dictionary PDF with ≥90% accuracy (digital) / ≥80% (scanned)
- [ ] Column structure preserved — left = English, right = Tamil
- [ ] Bold headwords detected and styled in DOCX/RTF/MD output
- [ ] Page range selection works for all formats (`1-5`, `3,7,10`, `all`)
- [ ] CLI processes a 50-page PDF in <60 seconds (digital) / <5 minutes (OCR @ 300 DPI)
- [ ] Web UI serves on localhost, all assets bundled, no internet needed
- [ ] Works on Windows 10/11 with Python 3.9+

---

**Status:** ⏸️ Awaiting review — no code written yet.
