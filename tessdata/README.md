# Tesseract Language Data (`tessdata/`)

This directory contains offline language model files required by `tesseract.js` for bilingual English and Tamil optical character recognition.

## Required Files

- `eng.traineddata.gz` (English Latin model, ~4 MB)
- `tam.traineddata.gz` (Tamil Unicode model, ~2 MB)

## Offline Download Instructions

When setting up on an offline machine, copy these pre-compressed `.gz` files directly into this directory from the official Tesseract.js repository:

- Source: `https://github.com/naptha/tessdata/tree/gh-pages/4.0.0`
- Direct URLs:
  - `https://github.com/naptha/tessdata/raw/gh-pages/4.0.0/eng.traineddata.gz`
  - `https://github.com/naptha/tessdata/raw/gh-pages/4.0.0/tam.traineddata.gz`

Alternatively, you can run:
```bash
node scripts/download-tessdata.mjs
```
