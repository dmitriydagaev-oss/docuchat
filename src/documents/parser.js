import { createRequire } from 'module';
import { readFile } from 'fs/promises';
import { extname } from 'path';
import mammoth from 'mammoth';

// pdf-parse uses CJS internals; import lib directly to avoid test-file side effects
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const PDF_MIME = 'application/pdf';
const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function isPdf(mimeType, filePath) {
  return mimeType === PDF_MIME || extname(filePath).toLowerCase() === '.pdf';
}

function isDocx(mimeType, filePath) {
  return mimeType === DOCX_MIME || extname(filePath).toLowerCase() === '.docx';
}

export async function parseDocument(filePath, mimeType, originalName) {
  let text;

  if (isPdf(mimeType, filePath)) {
    const buffer = await readFile(filePath);
    const data = await pdfParse(buffer);
    text = data.text;
  } else if (isDocx(mimeType, filePath)) {
    const result = await mammoth.extractRawText({ path: filePath });
    text = result.value;
  } else {
    throw new Error(`Unsupported file format: ${originalName}`);
  }

  const cleaned = text?.trim();
  if (!cleaned) {
    throw new Error(`Parsed text is empty: ${originalName}`);
  }

  return cleaned;
}
