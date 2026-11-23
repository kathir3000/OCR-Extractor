#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import path from 'node:path';
import { runPipeline } from './core/pipeline.js';
import { APP_CONFIG } from './utils/config.js';

const program = new Command();

program
  .name('ocr-extract')
  .description('Offline bilingual OCR and text extractor with layout preservation')
  .version('1.0.0')
  .argument('<input>', 'Path to input PDF or image file')
  .option('-p, --pages <range>', 'Page range to extract (e.g., "1-5", "3,7,10-15", "all")', 'all')
  .option('-f, --format <type>', 'Output format: docx, txt', APP_CONFIG.DEFAULT_FORMAT)
  .option('-o, --output <path>', 'Custom output file path')
  .option('-l, --lang <codes>', 'OCR languages (e.g., "eng+tam")', APP_CONFIG.DEFAULT_LANG)
  .option('--dpi <number>', 'DPI for PDF rasterization', String(APP_CONFIG.DEFAULT_DPI))
  .option('--preserve-styles', 'Attempt bold headword and italic styling detection', false)
  .option('--force-ocr', 'Force OCR even if digital text layer is detected', false)
  .option('--layout <mode>', 'DOCX layout: table (default) or sequential', APP_CONFIG.DEFAULT_LAYOUT)
  .action(async (inputPath, options) => {
    console.log(chalk.bold.cyan('\n=== OCR-Extractor CLI ===\n'));
    console.log(chalk.gray(`Input:  ${inputPath}`));
    console.log(chalk.gray(`Pages:  ${options.pages}`));
    console.log(chalk.gray(`Format: ${options.format}`));
    console.log(chalk.gray(`Layout: ${options.layout}\n`));

    const spinner = ora('Initializing extraction pipeline...').start();

    try {
      const result = await runPipeline(inputPath, {
        pages: options.pages,
        format: options.format as 'docx' | 'txt',
        output: options.output,
        lang: options.lang,
        dpi: parseInt(options.dpi, 10),
        preserveStyles: options.preserveStyles,
        forceOcr: options.forceOcr,
        layout: options.layout as 'table' | 'sequential',
        onProgress: update => {
          spinner.text = `[${update.percent}%] ${update.message}`;
        }
      });

      spinner.succeed(chalk.green('Extraction complete!'));
      console.log(chalk.bold.green(`\nOutput file: ${result.outputPath}`));
      console.log(chalk.white(`Pages processed: ${result.totalPagesProcessed}`));
      console.log(chalk.white(`Entries paired:  ${result.totalEntriesExtracted}\n`));
    } catch (err) {
      spinner.fail(chalk.red('Extraction failed!'));
      console.error(chalk.red(`\nError: ${err instanceof Error ? err.message : String(err)}\n`));
      process.exit(1);
    }
  });

program.parse(process.argv);
