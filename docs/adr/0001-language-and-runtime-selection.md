# ADR-0001: Node.js and TypeScript as Core Runtime

## Status
Accepted

## Context
The user requested building an offline tool to extract text from scanned PDFs and images (bilingual English + Tamil dictionary pages), with page range controls and format preservation. Initial proposals evaluated Python (PyMuPDF + PyTesseract + OpenCV). The user specifically requested a Node.js / TypeScript stack, while accepting a 2–3× slower OCR throughput compared to native C++ Tesseract.

## Decision
We adopt **Node.js (>= 18)** with **TypeScript (strict mode)** as the unified language and runtime across CLI and Web components.

## Rationale
1. **Unified stack:** Both CLI (Commander.js) and Web (Express) share identical business logic, data models, and extraction libraries without bridging languages.
2. **Simplified local setup:** Users can execute `npm install` and run immediately via `npx` or local node scripts without managing Python virtual environments or wheels.
3. **Strong typing:** TypeScript interfaces ensure reliable data flow between extraction, bounding-box geometry, entry-pairing algorithms, and document writers.
4. **Performance acceptance:** The user explicitly accepted that WebAssembly-based OCR in Node.js is 2–3× slower than native binaries for scanned pages.

## Consequences
- Requires WebAssembly-compatible OCR engine (`tesseract.js`).
- Rasterization of scanned PDFs into images requires a helper binary or wrapper (`node-poppler`).
- Development requires a TypeScript build step (`tsc`) or runtime execution tool (`tsx`).
