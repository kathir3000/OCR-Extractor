import fs from 'node:fs/promises';
import path from 'node:path';
import { PageExtractionResult, PairedEntry } from '../types/index.js';

export interface RtfWriterOptions {
  layout?: 'table' | 'sequential';
  preserveStyles?: boolean;
}

/**
 * Generate a Rich Text Format (.rtf) document from extracted pages.
 * Supports Unicode (Tamil script) via standard \\uN? RTF control sequences.
 */
export async function writeRtf(
  results: PageExtractionResult[],
  outputPath: string,
  options: RtfWriterOptions = {}
): Promise<string> {
  const { layout = 'table', preserveStyles = true } = options;

  let rtf = '{\\rtf1\\ansi\\ansicpg1252\\deff0\\nouicompat\\deflang1033\n';
  rtf += '{\\fonttbl{\\f0\\fnil\\fcharset0 Arial;}{\\f1\\fnil\\fcharset0 Latha;}}\n';
  rtf += '{\\colortbl ;\\red0\\green0\\blue0;\\red120\\green120\\blue120;}\n';
  rtf += '\\viewkind4\\uc1\n';

  for (const page of results) {
    rtf += `\\pard\\sa200\\b\\fs28 Page ${page.pageNumber}\\b0\\fs20\\par\n`;

    if (layout === 'table') {
      for (const entry of page.entries) {
        // Table row with 2 cells (5000 twips each)
        rtf += '\\trowd\\trgaph108\\trleft-108\\cellx4800\\cellx9600\n';
        rtf += '\\pard\\intbl\\ql ';
        rtf += formatRtfText(entry.english.text, true, preserveStyles);
        rtf += '\\cell ';
        rtf += '\\pard\\intbl\\ql ';
        rtf += formatRtfText(entry.tamil.text, false, preserveStyles);
        rtf += '\\cell\\row\n';
      }
      rtf += '\\pard\\par\n';
    } else {
      for (const entry of page.entries) {
        rtf += '\\pard\\sa100 ';
        rtf += formatRtfText(entry.english.text, true, preserveStyles);
        rtf += '\\par ';
        rtf += formatRtfText(entry.tamil.text, false, preserveStyles);
        rtf += '\\par\\cf2 ----------------------------------------\\cf1\\par\n';
      }
    }
  }

  rtf += '}\n';

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, rtf, 'utf8');

  return outputPath;
}

function formatRtfText(text: string, isEnglish: boolean, preserveStyles: boolean): string {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return '';

  return lines.map((line, idx) => {
    let formatted = encodeRtfUnicode(line);

    if (preserveStyles && isEnglish && idx === 0 && line.includes(':')) {
      const colonIdx = line.indexOf(':');
      const headword = line.substring(0, colonIdx + 1);
      const rest = line.substring(colonIdx + 1);
      formatted = `\\b ${encodeRtfUnicode(headword)}\\b0 ${encodeRtfUnicode(rest)}`;
    }

    return formatted;
  }).join('\\line ');
}

function encodeRtfUnicode(str: string): string {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 92) { // \
      out += '\\\\';
    } else if (code === 123) { // {
      out += '\\{';
    } else if (code === 125) { // }
      out += '\\}';
    } else if (code < 128) {
      out += str[i];
    } else {
      let rtfCode = code;
      if (rtfCode > 32767) {
        rtfCode = rtfCode - 65536;
      }
      out += `\\u${rtfCode}?`;
    }
  }
  return out;
}
