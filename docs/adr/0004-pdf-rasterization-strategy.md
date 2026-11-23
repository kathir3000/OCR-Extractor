# ADR-0004: PDF-to-Image Rasterization Strategy

## Status
Accepted

## Context
When input is a scanned PDF with no embedded digital text layer, the pages must be rasterized into high-resolution images (PNG/TIFF at 300 DPI) before they can be processed by OCR engines (`tesseract.js`) and preprocessors (`sharp`).

## Decision
1. Use **`node-poppler`** (wrapping Poppler's `pdftocairo` / `pdftoppm`) as the primary rasterizer for high-fidelity 300 DPI image rendering on scanned PDFs.
2. Provide pre-rasterization image preprocessing using **`sharp`** (grayscale conversion, contrast normalization, and edge sharpening) to maximize OCR character confidence.
3. For digital PDFs that already contain embedded text layers (such as Tamil Digital Library PDFs with searchable OCR overlays), bypass rasterization entirely and use `pdf.js-extract` directly.

## Rationale
- Poppler generates crisp, artifact-free text rasterization suitable for complex scripts like Tamil.
- Sharp operates on native libvips binaries, offering fast image preprocessing with low memory overhead.
- Direct digital extraction bypasses rasterization overhead whenever text layers are detected.

## Consequences
- Requires the Poppler utility to be present on the host system when processing scanned PDFs via Track C (standard package on Linux/macOS; prebuilt zip on Windows).
- Direct image inputs (JPG/PNG/TIFF) do not require Poppler.
