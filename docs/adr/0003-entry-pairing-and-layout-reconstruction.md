# ADR-0003: Two-Column Spatial Analysis and Entry Pairing (Avoiding Bulk Grouping)

## Status
Accepted

## Context
The sample input documents are bilingual dictionaries structured into two distinct columns: English headwords and definitions on the left, and Tamil translations on the right. 

Naïve OCR or reading-order text extractors process the page either by reading left-to-right across columns (interleaving garbled lines) or by extracting column 1 completely followed by column 2 completely (bulk-grouping all English first, followed by all Tamil at the end). The user explicitly specified:
- **Bulk grouping is strictly unacceptable.**
- Output should preserve the relationship between English headwords and Tamil meanings:
  - **Preferred:** Two-column table in Word DOCX (Left: English, Right: Tamil).
  - **Alternative:** Sequential per-entry pairing (English definition block immediately followed by Tamil translation block).

## Decision
Implement a spatial layout analyzer consisting of:
1. **Column Detection via X-Clustering:** Analyze bounding boxes $(x_0, y_0, x_1, y_1)$ of all recognized words/lines and partition the page into `left` and `right` columns using horizontal gap analysis and page midpoint heuristics.
2. **Block Segmentation:** Within each column, group consecutive lines into logical entry blocks based on vertical $(y)$ spacing thresholds and entry header heuristics (e.g., words ending with `:` or hanging indents).
3. **Vertical Y-Overlap Pairing:** Match each left-column English block with right-column Tamil block(s) based on vertical overlap intervals $[y_{\text{start}}, y_{\text{end}}]$.
4. **Structured Representation:** Emit an array of `PairedEntry { english: TextBlock, tamil: TextBlock }` objects.

## Rationale
- Enables exact 1:1 mapping between foreign term and native translation.
- Decouples extraction geometry from output rendering: the same `PairedEntry[]` can render as rows in a DOCX table or as alternating sequential text in TXT.
- Eliminates column drift and line misalignments.

## Consequences
- Requires HOCR (bounding box) output from Tesseract or coordinate metadata from PDF text extraction.
- May require configurable vertical tolerance parameters for documents with irregular typography or skewed scans.
