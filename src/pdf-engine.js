import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// Always use the local bundled worker so PDFly works 100% offline with zero external requests
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

const PAGE_SIZES = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

const MARGINS = {
  none: 0,
  small: 20,
  normal: 44,
};

function yieldToUI() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

export function sanitizeFilename(name, fallback = 'PDFly-document.pdf') {
  const cleaned = String(name || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ');
  if (!cleaned) return fallback;
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

export function isPasswordError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    err?.name === 'PasswordException' ||
    msg.includes('password') ||
    msg.includes('encrypted')
  );
}

export function friendlyPdfError(err, fileName = 'this PDF') {
  if (isPasswordError(err)) {
    return `"${fileName}" is password-protected. Please unlock it first and try again.`;
  }
  const msg = String(err?.message || '');
  if (msg.toLowerCase().includes('invalid pdf') || msg.toLowerCase().includes('failed to parse')) {
    return `"${fileName}" does not appear to be a valid PDF file.`;
  }
  return `Could not read "${fileName}". Make sure it is a valid, unlocked PDF.`;
}

async function renderPageToDataUrl(page, maxWidth = 260, quality = 0.78) {
  const unscaled = page.getViewport({ scale: 1 });
  const scale = Math.min(1.6, Math.max(0.25, maxWidth / Math.max(unscaled.width, unscaled.height)));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  canvas.width = 0;
  canvas.height = 0;
  return dataUrl;
}

/**
 * Inspect a PDF file: returns cloned raw bytes, page count, and first-page thumbnail.
 */
export async function inspectPdfFile(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Clone bytes because PDF.js may transfer the underlying ArrayBuffer to the worker
  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  try {
    const pageCount = pdf.numPages;
    const firstPage = await pdf.getPage(1);
    const thumbnail = await renderPageToDataUrl(firstPage, 180, 0.76);
    firstPage.cleanup();
    return {
      bytes,
      pageCount,
      thumbnail,
      size: file.size,
      name: file.name,
    };
  } finally {
    await pdf.destroy();
  }
}

/**
 * Render a single thumbnail from an already-created PDF Uint8Array.
 */
export async function renderFirstPagePreview(bytes, maxWidth = 260) {
  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    useSystemFonts: true,
  });
  const pdf = await loadingTask.promise;
  try {
    const page = await pdf.getPage(1);
    const url = await renderPageToDataUrl(page, maxWidth, 0.8);
    page.cleanup();
    return url;
  } finally {
    await pdf.destroy();
  }
}

/**
 * Load a PDF and render thumbnails for every page progressively.
 */
export async function loadPdfPagesWithThumbnails(bytes, { maxWidth = 280, onMeta, onPage, signal } = {}) {
  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  try {
    const pageCount = pdf.numPages;
    if (onMeta) onMeta({ pageCount });

    const pages = [];
    for (let i = 1; i <= pageCount; i++) {
      if (signal?.aborted) break;
      const page = await pdf.getPage(i);
      const baseRotation = ((page.rotate || 0) % 360 + 360) % 360;
      const thumbnail = await renderPageToDataUrl(page, maxWidth, 0.76);
      page.cleanup();

      const info = {
        pageNumber: i,
        sourceIndex: i - 1,
        baseRotation,
        thumbnail,
      };
      pages.push(info);
      if (onPage) onPage(info, i, pageCount);
      if (i < pageCount) await yieldToUI();
    }
    return { pageCount, pages };
  } finally {
    await pdf.destroy();
  }
}

/**
 * Merge multiple PDF items in order using pdf-lib.
 */
export async function mergePdfs(items, onProgress) {
  if (!items || items.length < 2) {
    throw new Error('Please add at least 2 PDF files to merge.');
  }
  const mergedPdf = await PDFDocument.create();
  let totalPages = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (onProgress) {
      const pct = Math.round((i / items.length) * 84) + 4;
      onProgress(pct, `Adding "${item.name}" (${i + 1} of ${items.length})…`);
    }
    await yieldToUI();

    const src = await PDFDocument.load(item.bytes.slice(), {
      ignoreEncryption: false,
    });
    const copied = await mergedPdf.copyPages(src, src.getPageIndices());
    for (const page of copied) {
      mergedPdf.addPage(page);
      totalPages += 1;
    }
  }

  if (onProgress) onProgress(92, `Saving ${totalPages} pages…`);
  await yieldToUI();
  const outputBytes = await mergedPdf.save({ useObjectStreams: true });
  if (onProgress) onProgress(100, 'Done!');
  return { bytes: outputBytes, pageCount: totalPages };
}

/**
 * Parse page range strings like "1-3, 5, 8-10" into 1-indexed page numbers.
 */
export function parsePageRanges(raw, maxPage) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { pages: [], error: null };
  }

  const parts = trimmed.split(/[,;\s]+/).filter(Boolean);
  const seen = new Set();
  const pages = [];

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const n = Number(part);
      if (n < 1 || n > maxPage) {
        return { pages: [], error: `Page ${n} is out of range (1–${maxPage}).` };
      }
      if (!seen.has(n)) {
        seen.add(n);
        pages.push(n);
      }
      continue;
    }

    const match = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (match) {
      const start = Number(match[1]);
      const end = Number(match[2]);
      if (start < 1 || end < 1 || start > maxPage || end > maxPage) {
        return { pages: [], error: `Range "${part}" is out of range (1–${maxPage}).` };
      }
      if (start > end) {
        return { pages: [], error: `Range "${part}" is backwards — try ${end}-${start}.` };
      }
      for (let n = start; n <= end; n++) {
        if (!seen.has(n)) {
          seen.add(n);
          pages.push(n);
        }
      }
      continue;
    }

    return { pages: [], error: `Invalid range "${part}". Use numbers like 1-3, 5.` };
  }

  return { pages, error: null };
}

/**
 * Format a list of 1-indexed page numbers into compact ranges (e.g. "1-3, 5, 8-10").
 */
export function formatPageRanges(numbers) {
  const sorted = [...new Set(numbers)].filter((n) => n >= 1).sort((a, b) => a - b);
  if (!sorted.length) return '';
  const ranges = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const n = sorted[i];
    if (n === end + 1) {
      end = n;
    } else {
      ranges.push(start === end ? `${start}` : `${start}-${end}`);
      start = n;
      end = n;
    }
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`);
  return ranges.join(', ');
}

/**
 * Extract specific 1-indexed pages from a PDF into a new PDF.
 */
export async function extractPdfPages(sourceBytes, pageNumbers, onProgress) {
  if (!pageNumbers || !pageNumbers.length) {
    throw new Error('Select at least one page to extract.');
  }
  if (onProgress) onProgress(15, 'Loading PDF document…');
  await yieldToUI();

  const src = await PDFDocument.load(sourceBytes.slice(), { ignoreEncryption: false });
  const out = await PDFDocument.create();
  const indices = pageNumbers.map((n) => n - 1);

  if (onProgress) onProgress(48, `Extracting ${indices.length} page${indices.length === 1 ? '' : 's'}…`);
  await yieldToUI();

  const copied = await out.copyPages(src, indices);
  for (let i = 0; i < copied.length; i++) {
    out.addPage(copied[i]);
    if (onProgress && i % 5 === 0) {
      const pct = 48 + Math.round(((i + 1) / copied.length) * 38);
      onProgress(pct, `Copying page ${i + 1} of ${copied.length}…`);
    }
  }

  if (onProgress) onProgress(92, 'Saving new PDF…');
  await yieldToUI();
  const bytes = await out.save({ useObjectStreams: true });
  if (onProgress) onProgress(100, 'Done!');
  return { bytes, pageCount: copied.length };
}

/**
 * Decode an image File respecting EXIF orientation, apply optional extra rotation,
 * and return embeddable image bytes (preserving PNG transparency).
 */
async function prepareImageForEmbedding(file, rotationDeg = 0) {
  let bitmap = null;
  let imgEl = null;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    }
  } catch {
    bitmap = null;
  }

  let naturalWidth = 0;
  let naturalHeight = 0;
  if (bitmap) {
    naturalWidth = bitmap.width;
    naturalHeight = bitmap.height;
  } else {
    const objUrl = URL.createObjectURL(file);
    try {
      imgEl = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Could not decode "${file.name}".`));
        img.src = objUrl;
      });
      naturalWidth = imgEl.naturalWidth;
      naturalHeight = imgEl.naturalHeight;
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  const normRot = ((rotationDeg % 360) + 360) % 360;
  const swapDims = normRot === 90 || normRot === 270;

  // Cap ultra-large images at 2600px longest side to keep mobile memory safe & PDFs fast
  const maxDim = 2600;
  const longest = Math.max(naturalWidth, naturalHeight);
  const scale = longest > maxDim ? maxDim / longest : 1;
  const drawW = Math.max(1, Math.round(naturalWidth * scale));
  const drawH = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = swapDims ? drawH : drawW;
  canvas.height = swapDims ? drawW : drawH;
  const ctx = canvas.getContext('2d');

  const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
  if (!isPng) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((normRot * Math.PI) / 180);
  ctx.drawImage(bitmap || imgEl, -drawW / 2, -drawH / 2, drawW, drawH);

  if (bitmap) bitmap.close();

  const outMime = isPng ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, outMime, 0.92));
  if (!blob) throw new Error(`Could not process image "${file.name}".`);
  const width = canvas.width;
  const height = canvas.height;
  canvas.width = 0;
  canvas.height = 0;

  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { bytes, width, height, format: isPng ? 'png' : 'jpg' };
}

/**
 * Convert multiple JPG/PNG images into a clean PDF.
 */
export async function convertImagesToPdf(items, options = {}, onProgress) {
  if (!items || !items.length) {
    throw new Error('Add at least one JPG or PNG image.');
  }

  const orientation = options.orientation || 'portrait';
  const pageSizeKey = options.pageSize || 'a4';
  const margin = MARGINS[options.margin || 'small'] ?? MARGINS.small;

  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (onProgress) {
      const pct = Math.round((i / items.length) * 86) + 4;
      onProgress(pct, `Processing image ${i + 1} of ${items.length}…`);
    }
    await yieldToUI();

    const prepared = await prepareImageForEmbedding(item.file, item.rotation || 0);
    const embedded =
      prepared.format === 'png'
        ? await pdfDoc.embedPng(prepared.bytes)
        : await pdfDoc.embedJpg(prepared.bytes);

    let pageWidth;
    let pageHeight;
    if (pageSizeKey === 'fit') {
      pageWidth = prepared.width + margin * 2;
      pageHeight = prepared.height + margin * 2;
    } else {
      const [baseW, baseH] = PAGE_SIZES[pageSizeKey] || PAGE_SIZES.a4;
      if (orientation === 'landscape') {
        pageWidth = Math.max(baseW, baseH);
        pageHeight = Math.min(baseW, baseH);
      } else {
        pageWidth = Math.min(baseW, baseH);
        pageHeight = Math.max(baseW, baseH);
      }
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const availW = Math.max(10, pageWidth - margin * 2);
    const availH = Math.max(10, pageHeight - margin * 2);
    const fitScale = Math.min(availW / prepared.width, availH / prepared.height);
    const drawW = prepared.width * fitScale;
    const drawH = prepared.height * fitScale;
    const x = (pageWidth - drawW) / 2;
    const y = (pageHeight - drawH) / 2;

    page.drawImage(embedded, { x, y, width: drawW, height: drawH });
  }

  if (onProgress) onProgress(94, 'Saving PDF…');
  await yieldToUI();
  const bytes = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100, 'Done!');
  return { bytes, pageCount: items.length };
}

/**
 * Reorder, rotate, and delete pages from a single PDF.
 * plan: Array<{ sourceIndex: number, rotationDelta: number }>
 */
export async function organizePdf(sourceBytes, plan, onProgress) {
  if (!plan || !plan.length) {
    throw new Error('Keep at least one page before saving.');
  }
  if (onProgress) onProgress(18, 'Loading PDF document…');
  await yieldToUI();

  const src = await PDFDocument.load(sourceBytes.slice(), { ignoreEncryption: false });
  const out = await PDFDocument.create();
  const indices = plan.map((p) => p.sourceIndex);

  if (onProgress) onProgress(48, `Updating ${indices.length} page${indices.length === 1 ? '' : 's'}…`);
  await yieldToUI();

  const copied = await out.copyPages(src, indices);
  for (let i = 0; i < copied.length; i++) {
    const page = copied[i];
    const delta = plan[i].rotationDelta || 0;
    if (delta !== 0) {
      const current = page.getRotation().angle || 0;
      const next = (((current + delta) % 360) + 360) % 360;
      page.setRotation(degrees(next));
    }
    out.addPage(page);
  }

  if (onProgress) onProgress(90, 'Saving updated PDF…');
  await yieldToUI();
  const bytes = await out.save({ useObjectStreams: true });
  if (onProgress) onProgress(100, 'Done!');
  return { bytes, pageCount: copied.length };
}

/**
 * Trigger a reliable one-tap download of any Blob (PDF, PNG, JPG, ZIP).
 */
export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = String(filename || 'download').trim().replace(/[\\/:*?"<>|]+/g, '-');
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Trigger a reliable one-tap download of a PDF Blob.
 */
export function triggerDownload(blob, filename) {
  triggerBlobDownload(blob, sanitizeFilename(filename));
}

/**
 * Check if native Web Share API supports sharing PDF files.
 */
export function canSharePdf() {
  try {
    if (!navigator.share || !navigator.canShare) return false;
    const testFile = new File(['%PDF-1.4'], 'test.pdf', { type: 'application/pdf' });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export async function sharePdfBlob(blob, filename) {
  const file = new File([blob], sanitizeFilename(filename), { type: 'application/pdf' });
  await navigator.share({
    title: sanitizeFilename(filename),
    files: [file],
  });
}

/* ==================== PDF TO IMAGES + ZERO-DEPENDENCY ZIP ==================== */

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Create a valid standard ZIP archive (STORE method) entirely in browser memory.
 * Perfect for already-compressed PNG/JPG exports with zero external dependencies.
 */
export async function createZipBlob(entries) {
  const encoder = new TextEncoder();
  const parts = [];
  const centralDir = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = new Uint8Array(await entry.blob.arrayBuffer());
    const crc = crc32(data);
    const size = data.length;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE (no compression)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    parts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralDir.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let cdSize = 0;
  for (const ch of centralDir) {
    cdSize += ch.length;
    parts.push(ch);
  }

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);
  parts.push(eocd);

  return new Blob(parts, { type: 'application/zip' });
}

/**
 * Render all pages of a PDF to high-quality PNG or JPG images.
 */
export async function renderPdfToImages(
  bytes,
  { format = 'png', scale = 2, quality = 0.92, baseName = 'page' } = {},
  onProgress,
  signal
) {
  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpg' ? 'jpg' : 'png';
  const safeBase = String(baseName || 'PDFly')
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .trim() || 'PDFly';

  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    isEvalSupported: false,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  try {
    const total = pdf.numPages;
    const results = [];

    for (let i = 1; i <= total; i++) {
      if (signal?.aborted) break;
      if (onProgress) {
        onProgress(
          Math.round(((i - 1) / total) * 92) + 4,
          `Rendering page ${i} of ${total}…`
        );
      }
      await yieldToUI();

      const page = await pdf.getPage(i);
      const unscaled = page.getViewport({ scale: 1 });
      const longestUnscaled = Math.max(unscaled.width, unscaled.height, 1);
      // Guard mobile memory while preserving sharp high-res output
      const maxPixels = 3200;
      const effectiveScale = Math.min(scale, maxPixels / longestUnscaled);
      const viewport = page.getViewport({ scale: effectiveScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      page.cleanup();

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, mime, format === 'jpg' ? quality : undefined)
      );
      const width = canvas.width;
      const height = canvas.height;
      canvas.width = 0;
      canvas.height = 0;

      if (!blob) throw new Error(`Could not render page ${i}.`);
      const pad = String(i).padStart(total >= 100 ? 3 : total >= 10 ? 2 : 1, '0');
      results.push({
        pageNumber: i,
        blob,
        url: URL.createObjectURL(blob),
        width,
        height,
        size: blob.size,
        name: `${safeBase}-page-${pad}.${ext}`,
      });
    }

    if (onProgress) onProgress(100, 'Done!');
    return results;
  } finally {
    await pdf.destroy();
  }
}

/* ==================== SIGN PDF ==================== */

/**
 * Place a transparent PNG signature onto a chosen page of a PDF.
 * Position is given in normalized top-left coordinates (0..1).
 */
export async function signPdf(
  sourceBytes,
  { signatureBytes, pageNumber = 1, xNorm = 0.6, yNorm = 0.8, widthNorm = 0.28 },
  onProgress
) {
  if (!signatureBytes || !signatureBytes.length) {
    throw new Error('Please draw or type your signature first.');
  }
  if (onProgress) onProgress(20, 'Loading PDF document…');
  await yieldToUI();

  const pdfDoc = await PDFDocument.load(sourceBytes.slice(), { ignoreEncryption: false });
  const pages = pdfDoc.getPages();
  const idx = Math.max(0, Math.min(pages.length - 1, pageNumber - 1));
  const page = pages[idx];

  if (onProgress) onProgress(55, `Placing signature on page ${idx + 1}…`);
  await yieldToUI();

  const sigImage = await pdfDoc.embedPng(signatureBytes);
  const { width: pageW, height: pageH } = page.getSize();
  const aspect = sigImage.height / Math.max(sigImage.width, 1);

  const drawW = Math.max(40, Math.min(pageW * 0.85, pageW * widthNorm));
  const drawH = drawW * aspect;

  // Center signature horizontally/vertically around the normalized anchor point
  let x = xNorm * pageW - drawW / 2;
  let y = (1 - yNorm) * pageH - drawH / 2;

  x = Math.max(8, Math.min(pageW - drawW - 8, x));
  y = Math.max(8, Math.min(pageH - drawH - 8, y));

  page.drawImage(sigImage, { x, y, width: drawW, height: drawH });

  if (onProgress) onProgress(90, 'Saving signed PDF…');
  await yieldToUI();
  const bytes = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100, 'Done!');
  return { bytes, pageCount: pages.length };
}

/* ==================== ADD PAGE NUMBERS ==================== */

function hexToRgbColor(hex) {
  const clean = String(hex || '#334155').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return rgb(
    Number.isFinite(r) ? r : 0.2,
    Number.isFinite(g) ? g : 0.25,
    Number.isFinite(b) ? b : 0.33
  );
}

export function formatPageNumberLabel(displayNum, totalDisplay, format = 'number') {
  if (format === 'page-only') return `Page ${displayNum}`;
  if (format === 'fraction') return `${displayNum} / ${totalDisplay}`;
  if (format === 'page-of') return `Page ${displayNum} of ${totalDisplay}`;
  return `${displayNum}`;
}

export async function addPageNumbers(
  sourceBytes,
  {
    position = 'bottom-center',
    format = 'number',
    fontSize = 11,
    startNumber = 1,
    skipFirst = false,
    color = '#334155',
    margin = 28,
  } = {},
  onProgress
) {
  if (onProgress) onProgress(18, 'Loading PDF document…');
  await yieldToUI();

  const pdfDoc = await PDFDocument.load(sourceBytes.slice(), { ignoreEncryption: false });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;
  const start = Math.max(1, Math.floor(Number(startNumber) || 1));
  const totalLabelNum = start + totalPages - 1;
  const rgbColor = hexToRgbColor(color);
  const clampedSize = Math.max(8, Math.min(28, Number(fontSize) || 11));
  const pad = Math.max(12, Math.min(64, Number(margin) || 28));

  for (let i = 0; i < totalPages; i++) {
    if (skipFirst && i === 0) continue;
    const page = pages[i];
    const { width, height } = page.getSize();
    const displayNum = start + i;
    const label = formatPageNumberLabel(displayNum, totalLabelNum, format);
    const textWidth = font.widthOfTextAtSize(label, clampedSize);

    let x = (width - textWidth) / 2;
    let y = pad;

    if (position.endsWith('left')) x = pad;
    else if (position.endsWith('right')) x = width - textWidth - pad;

    if (position.startsWith('top')) y = height - pad - clampedSize;

    page.drawText(label, {
      x: Math.max(8, Math.min(width - textWidth - 8, x)),
      y: Math.max(8, Math.min(height - clampedSize - 8, y)),
      size: clampedSize,
      font,
      color: rgbColor,
    });

    if (onProgress && (i % 4 === 0 || i === totalPages - 1)) {
      onProgress(24 + Math.round(((i + 1) / totalPages) * 64), `Numbering page ${i + 1} of ${totalPages}…`);
    }
  }

  if (onProgress) onProgress(92, 'Saving numbered PDF…');
  await yieldToUI();
  const bytes = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100, 'Done!');
  return { bytes, pageCount: totalPages };
}

/* ==================== ADD WATERMARK ==================== */

export async function addWatermark(
  sourceBytes,
  {
    text = 'CONFIDENTIAL',
    opacity = 0.28,
    fontSize = 56,
    color = '#475569',
    style = 'diagonal', // 'diagonal' | 'horizontal' | 'grid'
  } = {},
  onProgress
) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    throw new Error('Enter watermark text first (for example, CONFIDENTIAL or DRAFT).');
  }

  if (onProgress) onProgress(18, 'Loading PDF document…');
  await yieldToUI();

  const pdfDoc = await PDFDocument.load(sourceBytes.slice(), { ignoreEncryption: false });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();
  const rgbColor = hexToRgbColor(color);
  const alpha = Math.max(0.06, Math.min(0.9, Number(opacity) || 0.28));
  const baseSize = Math.max(14, Math.min(140, Number(fontSize) || 56));

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const { width, height } = page.getSize();

    if (style === 'grid') {
      const tileSize = Math.max(14, Math.min(baseSize * 0.52, Math.min(width, height) * 0.08));
      const tw = font.widthOfTextAtSize(cleanText, tileSize);
      const stepX = Math.max(tw + 60, width / 2.2);
      const stepY = Math.max(tileSize * 4.2, height / 3.4);
      const angle = 35;
      const rad = (angle * Math.PI) / 180;

      for (let gx = -width * 0.2; gx < width * 1.1; gx += stepX) {
        for (let gy = -height * 0.1; gy < height * 1.1; gy += stepY) {
          page.drawText(cleanText, {
            x: gx,
            y: gy,
            size: tileSize,
            font,
            color: rgbColor,
            opacity: alpha,
            rotate: degrees(angle),
            // mild diagonal offset using cos/sin not needed across full tile grid
          });
        }
      }
      void rad;
    } else {
      const angle = style === 'horizontal' ? 0 : 45;
      const maxSpan = angle === 0 ? width * 0.86 : Math.hypot(width, height) * 0.66;
      const rawW = font.widthOfTextAtSize(cleanText, baseSize);
      const size = rawW > maxSpan ? Math.max(12, (baseSize * maxSpan) / rawW) : baseSize;
      const tw = font.widthOfTextAtSize(cleanText, size);
      const th = size * 0.72;
      const rad = (angle * Math.PI) / 180;

      // Rotate around the true center of the page
      const cx = width / 2;
      const cy = height / 2;
      const x = cx - (tw / 2) * Math.cos(rad) + (th / 2) * Math.sin(rad);
      const y = cy - (tw / 2) * Math.sin(rad) - (th / 2) * Math.cos(rad);

      page.drawText(cleanText, {
        x,
        y,
        size,
        font,
        color: rgbColor,
        opacity: alpha,
        rotate: degrees(angle),
      });
    }

    if (onProgress && (i % 4 === 0 || i === pages.length - 1)) {
      onProgress(24 + Math.round(((i + 1) / pages.length) * 64), `Watermarking page ${i + 1} of ${pages.length}…`);
    }
  }

  if (onProgress) onProgress(92, 'Saving watermarked PDF…');
  await yieldToUI();
  const bytes = await pdfDoc.save({ useObjectStreams: true });
  if (onProgress) onProgress(100, 'Done!');
  return { bytes, pageCount: pages.length };
}
