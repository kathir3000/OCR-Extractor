# ADR-0002: Tesseract.js with Local Traineddata for Offline OCR

## Status
Accepted

## Context
The application must function strictly **offline** without external API calls, cloud dependencies, or online model downloads at runtime. Furthermore, the documents contain bilingual English and Tamil text. By default, `tesseract.js` attempts to download `.traineddata.gz` files from remote CDNs over the network upon initialization.

## Decision
1. Use **`tesseract.js` (v5)** as the primary OCR engine.
2. Pre-bundle `eng.traineddata.gz` and `tam.traineddata.gz` in a local `tessdata/` directory inside the repository.
3. Configure `tesseract.js` with `langPath: path.resolve(__dirname, '../../tessdata')` and `cacheMethod: 'none'` to enforce 100% offline local execution.
4. Provide a `--fast-ocr` CLI option to allow advanced users with a native system `tesseract` binary to bypass WASM for speed, while keeping WASM as the default.

## Rationale
- Zero network requests required at runtime.
- Pre-bundling ensures out-of-the-box support for both English (Latin script) and Tamil (Unicode script).
- Tesseract v5's LSTM recognition model handles Tamil conjuncts and ligatures accurately compared to older legacy engines.

## Consequences
- The repository or initial distribution will include `~6 MB` of compressed language model files.
- Memory usage during OCR will range from 200MB to 400MB due to the WASM heap.
