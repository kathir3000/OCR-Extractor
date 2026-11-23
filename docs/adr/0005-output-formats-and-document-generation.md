# ADR-0005: Output Formats and Document Generation

## Status
Accepted

## Context
Extracted text and paired entries must be exported into user-friendly document formats. The primary formats prioritized by the user are **DOCX** (Microsoft Word) and **TXT** (Plain text). Additional formats (Markdown, RTF) are deprioritized for initial phases.

## Decision
1. **DOCX Generation (`docx` npm package):**
   - By default, generate a 2-column Word table where column 1 contains English entry text and column 2 contains Tamil translations.
   - Support an optional `--layout sequential` flag to write alternating paragraphs instead of tables.
   - Support an optional `--preserve-styles` flag to apply bold and italic styling to recognized headwords and grammatical citations.
2. **TXT Generation (Native file writing):**
   - Output structured, human-readable plain text using sequential entry blocks separated by clear dividers (`---`) and page markers (`=== Page N ===`).
3. Markdown and RTF output modules remain specified in the architecture but deferred to secondary development.

## Rationale
- The `docx` npm library is pure JavaScript, actively maintained, and produces clean Office Open XML documents without external Office or LibreOffice installations.
- Tables in DOCX are robust, prevent text wrapping cross-contamination, and closely reflect the original printed dictionary appearance.
- Plain text provides a lightweight, universal fallback for downstream processing or script pipelines.

## Consequences
- Requires mapping internal abstract `PairedEntry` structures to Word `Table`, `TableRow`, and `Paragraph` definitions.
