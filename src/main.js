import '@fontsource-variable/plus-jakarta-sans';
import './styles.css';
import { icons } from './icons.js';
import {
  formatBytes,
  sanitizeFilename,
  friendlyPdfError,
  inspectPdfFile,
  renderFirstPagePreview,
  loadPdfPagesWithThumbnails,
  mergePdfs,
  parsePageRanges,
  formatPageRanges,
  extractPdfPages,
  convertImagesToPdf,
  organizePdf,
  renderPdfToImages,
  createZipBlob,
  signPdf,
  addPageNumbers,
  formatPageNumberLabel,
  addWatermark,
  triggerDownload,
  triggerBlobDownload,
  canSharePdf,
  sharePdfBlob,
} from './pdf-engine.js';
import {
  SUPPORT_EMAIL,
  renderPrivacyPage,
  renderTermsPage,
  renderContactPage,
} from './legal-pages.js';
import {
  SITE_ORIGIN,
  HOME_META,
  LEGAL_META,
  SEO_TOOL_PAGES,
  HOME_TOOL_CARDS,
  renderToolSeoSection,
} from './seo-content.js';

const LEGACY_HASH_TO_ROUTE = {
  merge: 'merge-pdf',
  split: 'split-pdf',
  images: 'image-to-pdf',
  organize: 'organize-pdf',
  rotate: 'rotate-pdf',
  'pdf-to-images': 'pdf-to-images',
  sign: 'sign-pdf',
  'page-numbers': 'page-numbers',
  watermark: 'watermark-pdf',
};

const TOOLS = [
  {
    id: 'merge',
    title: 'Merge PDF',
    shortDesc: 'Combine multiple PDFs in any order',
    subtitle: 'Add PDFs, reorder by dragging or arrows, and combine into one.',
    icon: 'merge',
  },
  {
    id: 'split',
    title: 'Split PDF',
    shortDesc: 'Extract pages by tap or range',
    subtitle: 'Tap page thumbnails or type ranges like 1-3, 5 to save a new PDF.',
    icon: 'split',
  },
  {
    id: 'images',
    title: 'Images to PDF',
    shortDesc: 'Turn JPG & PNG photos into PDF',
    subtitle: 'Reorder photos, pick portrait or landscape, and export a clean PDF.',
    icon: 'images',
  },
  {
    id: 'organize',
    title: 'Organize & Rotate',
    shortDesc: 'Rotate 90° or remove pages',
    subtitle: 'Rotate individual pages, reorder them, or delete pages you do not need.',
    icon: 'organize',
  },
  {
    id: 'pdf-to-images',
    title: 'PDF to Images',
    shortDesc: 'Save pages as PNG or JPG',
    subtitle: 'Render crisp PNG or JPG images and save individually or all in a ZIP.',
    icon: 'pdfToImages',
  },
  {
    id: 'sign',
    title: 'Sign PDF',
    shortDesc: 'Draw or type your signature',
    subtitle: 'Create your signature, tap where to place it, and save your signed PDF.',
    icon: 'sign',
  },
  {
    id: 'page-numbers',
    title: 'Page Numbers',
    shortDesc: 'Add clean page numbering',
    subtitle: 'Stamp page numbers across every page with custom position and style.',
    icon: 'pageNumbers',
  },
  {
    id: 'watermark',
    title: 'Add Watermark',
    shortDesc: 'Stamp text across every page',
    subtitle: 'Add CONFIDENTIAL, DRAFT, or custom text with opacity and size controls.',
    icon: 'watermark',
  },
];

const TOOL_MAP = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
const LEGAL_ROUTES = new Set(['privacy', 'terms', 'contact']);
const SHARE_SUPPORTED = canSharePdf();
const IS_IOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const IS_STANDALONE =
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

const SIG_FONT_SPECS = {
  1: { label: 'Script', css: 'italic 54px "Brush Script MT", "Segoe Script", "Snell Roundhand", "Apple Chancery", cursive', cls: 'sig-font-1' },
  2: { label: 'Classic', css: 'italic 600 44px Georgia, "Times New Roman", serif', cls: 'sig-font-2' },
  3: { label: 'Hand', css: '42px "Lucida Handwriting", "Comic Sans MS", cursive', cls: 'sig-font-3' },
};

const state = {
  route: 'home',
  deferredInstallPrompt: null,
  installDismissed: false,
  toast: null,
  toastTimer: null,
  dragSource: null,
  emailCopied: false,

  // 1. Merge PDF
  merge: {
    items: [],
    outputName: 'PDFly-merged.pdf',
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    result: null,
  },

  // 2. Split PDF
  split: {
    fileName: '',
    fileSize: 0,
    bytes: null,
    pageCount: 0,
    pages: [],
    loadingThumbs: false,
    thumbProgress: 0,
    selected: new Set(),
    rangeInput: '',
    rangeError: '',
    outputName: '',
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    result: null,
    abortCtrl: null,
  },

  // 3. Images to PDF
  images: {
    items: [],
    orientation: 'portrait',
    pageSize: 'a4',
    margin: 'small',
    outputName: 'PDFly-images.pdf',
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    result: null,
  },

  // 4. Organize & Rotate
  organize: {
    fileName: '',
    fileSize: 0,
    bytes: null,
    pageCount: 0,
    pages: [],
    loadingThumbs: false,
    thumbProgress: 0,
    outputName: '',
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    result: null,
    abortCtrl: null,
  },

  // 5. PDF to Images
  pdfToImages: {
    fileName: '',
    fileSize: 0,
    bytes: null,
    pageCount: 0,
    format: 'png', // 'png' | 'jpg'
    scale: 2, // 1.5 | 2 | 3
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    exported: [], // { pageNumber, blob, url, width, height, size, name }
    zipping: false,
    abortCtrl: null,
  },

  // 6. Sign PDF
  sign: {
    fileName: '',
    fileSize: 0,
    bytes: null,
    pageCount: 0,
    pages: [], // { pageNumber, thumbnail }
    targetPage: 1,
    mode: 'draw', // 'draw' | 'type'
    inkColor: '#0F172A',
    strokes: [], // Array<Array<{x, y}>> normalized 0..1 on signature pad
    typedText: '',
    typedStyle: 1,
    sigPreviewUrl: '', // PNG dataURL for overlay preview
    sigWidthNorm: 0.3,
    xNorm: 0.72,
    yNorm: 0.84,
    outputName: '',
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    result: null,
    loadingThumbs: false,
  },

  // 7. Add Page Numbers
  pageNumbers: {
    fileName: '',
    fileSize: 0,
    bytes: null,
    pageCount: 0,
    previewUrl: '',
    position: 'bottom-center',
    format: 'number', // 'number' | 'page-only' | 'fraction' | 'page-of'
    fontSize: 12,
    startNumber: 1,
    skipFirst: false,
    color: '#334155',
    margin: 28,
    outputName: '',
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    result: null,
  },

  // 8. Add Watermark
  watermark: {
    fileName: '',
    fileSize: 0,
    bytes: null,
    pageCount: 0,
    previewUrl: '',
    text: 'CONFIDENTIAL',
    opacity: 28, // 6..90 percent
    fontSize: 56,
    color: '#475569',
    style: 'diagonal', // 'diagonal' | 'horizontal' | 'grid'
    outputName: '',
    busy: false,
    progress: 0,
    progressText: '',
    error: '',
    result: null,
  },
};

let idCounter = 1;
const nextId = () => `item-${idCounter++}`;

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function baseNameWithoutPdf(filename) {
  return String(filename || 'document').replace(/\.pdf$/i, '') || 'document';
}

function showToast(message, actionLabel = null, onAction = null, durationMs = 3400) {
  if (state.toastTimer) clearTimeout(state.toastTimer);
  state.toast = { message, actionLabel, onAction };
  renderToast();
  state.toastTimer = setTimeout(() => {
    state.toast = null;
    renderToast();
  }, durationMs);
}

/* ==================== ROUTING (CLEAN SEO PATHS + LEGACY HASHES) ==================== */
function getActiveToolId(route = state.route) {
  return SEO_TOOL_PAGES[route]?.toolId || null;
}

function updatePageMeta(route) {
  let meta = HOME_META;
  if (SEO_TOOL_PAGES[route]) meta = SEO_TOOL_PAGES[route];
  else if (LEGAL_META[route]) meta = LEGAL_META[route];

  document.title = meta.title;

  let descEl = document.querySelector('meta[name="description"]');
  if (!descEl) {
    descEl = document.createElement('meta');
    descEl.setAttribute('name', 'description');
    document.head.appendChild(descEl);
  }
  descEl.setAttribute('content', meta.description);

  const canonicalUrl = meta.path === '/' ? SITE_ORIGIN : `${SITE_ORIGIN}${meta.path}`;
  let canonEl = document.querySelector('link[rel="canonical"]');
  if (!canonEl) {
    canonEl = document.createElement('link');
    canonEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonEl);
  }
  canonEl.setAttribute('href', canonicalUrl);
}

function getRouteFromLocation() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const slug = path.replace(/^\/+/, '');
  if (SEO_TOOL_PAGES[slug]) return slug;
  if (LEGAL_ROUTES.has(slug)) return slug;

  const hash = (window.location.hash || '').replace(/^#\/?/, '').trim();
  if (LEGAL_ROUTES.has(hash)) {
    history.replaceState(null, '', `/${hash}`);
    return hash;
  }
  if (SEO_TOOL_PAGES[hash]) {
    history.replaceState(null, '', `/${hash}`);
    return hash;
  }
  if (LEGACY_HASH_TO_ROUTE[hash]) {
    const mapped = LEGACY_HASH_TO_ROUTE[hash];
    history.replaceState(null, '', `/${mapped}`);
    return mapped;
  }
  return 'home';
}

function navigate(route) {
  let target = 'home';
  const normalized = String(route || '').replace(/^\/+/, '');
  const resolved = LEGACY_HASH_TO_ROUTE[normalized] || normalized;

  if (LEGAL_ROUTES.has(resolved)) {
    target = resolved;
    history.pushState(null, '', `/${resolved}`);
  } else if (SEO_TOOL_PAGES[resolved]) {
    target = resolved;
    history.pushState(null, '', `/${resolved}`);
  } else {
    target = 'home';
    history.pushState(null, '', '/');
  }

  state.route = target;
  if (target === 'contact') state.emailCopied = false;
  render(true);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function hasStickyBar() {
  const toolId = getActiveToolId(state.route);
  if (toolId === 'merge') return state.merge.items.length > 0 && !state.merge.result && !state.merge.busy;
  if (toolId === 'split') return Boolean(state.split.bytes) && !state.split.result && !state.split.busy;
  if (toolId === 'images') return state.images.items.length > 0 && !state.images.result && !state.images.busy;
  if (toolId === 'organize') return Boolean(state.organize.bytes) && !state.organize.result && !state.organize.busy;
  if (toolId === 'pdf-to-images') return Boolean(state.pdfToImages.bytes) && !state.pdfToImages.busy && state.pdfToImages.exported.length === 0;
  if (toolId === 'sign') return Boolean(state.sign.bytes) && !state.sign.result && !state.sign.busy;
  if (toolId === 'page-numbers') return Boolean(state.pageNumbers.bytes) && !state.pageNumbers.result && !state.pageNumbers.busy;
  if (toolId === 'watermark') return Boolean(state.watermark.bytes) && !state.watermark.result && !state.watermark.busy;
  return false;
}

/* ==================== SHARED CHROME ==================== */
function renderHeader() {
  const showInstallChip = Boolean(state.deferredInstallPrompt) && !IS_STANDALONE;
  return `
    <header class="site-header">
      <div class="container header-inner">
        <button type="button" class="brand-btn" data-action="go-home" aria-label="PDFly Home">
          <img class="brand-logo" src="/icons/icon.svg" alt="" width="38" height="38" />
          <span class="brand-text">
            <span class="brand-name">PDFly</span>
            <span class="brand-tagline-mini">Fast, Private PDF Tools</span>
          </span>
        </button>
        <div class="header-actions">
          <span class="privacy-badge" title="100% Private — Files Never Leave Your Device">
            ${icons.shieldCheck()}
            <span class="privacy-badge-short">100% Private</span>
            <span class="privacy-badge-long">100% Private — Files Never Leave Your Device</span>
          </span>
          ${
            showInstallChip
              ? `<button type="button" class="install-chip" data-action="install-pwa">
                  ${icons.smartphone()}
                  <span>Install</span>
                </button>`
              : ''
          }
        </div>
      </div>
    </header>
  `;
}

function renderFooter() {
  return `
    <footer class="site-footer">
      <div class="container footer-inner">
        <span class="footer-trust">
          ${icons.lock()}
          <span>100% Private — Files Never Leave Your Device</span>
        </span>
        <nav class="footer-links" aria-label="Footer navigation">
          <a href="/privacy" class="footer-link" data-nav="/privacy" id="footer-privacy-link">Privacy Policy</a>
          <span class="footer-dot" aria-hidden="true">·</span>
          <a href="/terms" class="footer-link" data-nav="/terms" id="footer-terms-link">Terms of Service</a>
          <span class="footer-dot" aria-hidden="true">·</span>
          <a href="/contact" class="footer-link" data-nav="/contact" id="footer-contact-link">Contact Us</a>
        </nav>
        <span class="footer-copy">© 2027 PDFly</span>
      </div>
    </footer>
  `;
}

/**
 * Reserved clean breathing room below the workspace for future Google AdSense banners,
 * deliberately separated from sticky action bars and buttons to prevent accidental taps.
 */
function renderAdSlotZone() {
  return `<div class="ad-slot-zone" data-ad-slot="bottom-banner" aria-hidden="true"></div>`;
}

function renderInstallBanner() {
  if (IS_STANDALONE || state.installDismissed) return '';
  if (state.deferredInstallPrompt) {
    return `
      <div class="pwa-banner" role="region" aria-label="Install PDFly">
        <img class="pwa-banner-icon" src="/icons/icon.svg" alt="" width="40" height="40" />
        <div class="pwa-banner-text">
          <div class="pwa-banner-title">Add PDFly to your Home Screen</div>
          <div class="pwa-banner-desc">Instant launch, works offline, feels like a native app.</div>
        </div>
        <button type="button" class="pwa-banner-btn" data-action="install-pwa">Install</button>
        <button type="button" class="pwa-dismiss" data-action="dismiss-install" aria-label="Dismiss install banner">
          ${icons.x()}
        </button>
      </div>
    `;
  }
  if (IS_IOS) {
    return `
      <div class="pwa-banner" role="region" aria-label="Add to Home Screen on iOS">
        <img class="pwa-banner-icon" src="/icons/icon.svg" alt="" width="40" height="40" />
        <div class="pwa-banner-text">
          <div class="pwa-banner-title">Put PDFly in your pocket</div>
          <div class="pwa-banner-desc">Tap Share in Safari, then choose “Add to Home Screen”.</div>
        </div>
        <button type="button" class="pwa-dismiss" data-action="dismiss-install" aria-label="Dismiss tip">
          ${icons.x()}
        </button>
      </div>
    `;
  }
  return '';
}

function renderHomeView() {
  return `
    <section class="hero">
      <h1 class="hero-title">Fast, Private PDF Tools in Your Pocket</h1>
      <p class="hero-subtitle">8 everyday PDF tools running 100% on your device — no uploads, no accounts, no waiting.</p>
    </section>

    <section class="tool-grid" aria-label="PDF Tools">
      ${HOME_TOOL_CARDS.map(
        (card) => `
        <a href="${card.path}" class="tool-card" data-tool="${card.toolId}" data-nav="${card.path}" id="tool-card-${card.toolId}">
          <span class="tool-icon-box">${icons[card.icon]()}</span>
          <span class="tool-card-arrow">${icons.chevronRight()}</span>
          <span class="tool-card-body">
            <h2 class="tool-card-title">${esc(card.navLabel)}</h2>
            <p class="tool-card-desc">${esc(card.shortDesc)}</p>
          </span>
        </a>
      `
      ).join('')}
    </section>

    <section class="trust-strip" aria-label="Privacy and speed highlights">
      <div class="trust-item">
        <span class="trust-item-icon">${icons.lock()}</span>
        <span class="trust-item-title">Zero Uploads</span>
        <span class="trust-item-sub">Everything runs locally in your browser</span>
      </div>
      <div class="trust-item">
        <span class="trust-item-icon">${icons.zap()}</span>
        <span class="trust-item-title">Instant Speed</span>
        <span class="trust-item-sub">No queues, no server wait times</span>
      </div>
      <div class="trust-item">
        <span class="trust-item-icon">${icons.wifiOff()}</span>
        <span class="trust-item-title">Works Offline</span>
        <span class="trust-item-sub">Install once and use anywhere</span>
      </div>
    </section>

    ${renderInstallBanner()}
    ${renderAdSlotZone()}
    ${renderHomeFaqSection()}
  `;
}

function renderHomeFaqSection() {
  const faqs = [
    {
      q: 'Are my PDF files uploaded to any server?',
      a: 'No. Every tool runs 100% inside your own browser using pdf-lib and PDF.js. Your PDFs, photos, and signatures never leave your device and are cleared from memory as soon as you close or refresh the tab.',
    },
    {
      q: 'Does PDFly work offline?',
      a: 'Yes. After your first visit, PDFly caches its core app files and local PDF engine directly on your phone or computer so you can merge, split, convert, sign, number, and watermark PDFs even without an internet connection.',
    },
    {
      q: 'Is PDFly free to use?',
      a: 'Yes—all 8 tools are free for both personal and professional use with no accounts or sign-ups required. PDFly may display lightweight ads to keep the tools free.',
    },
    {
      q: 'Is there a file size or page limit?',
      a: 'PDFly has no server upload limits because nothing is uploaded. Very large PDFs (hundreds of pages or ultra-high-resolution scans) depend only on your device’s available memory and speed.',
    },
    {
      q: 'Can I install PDFly on my phone like an app?',
      a: 'Yes! On Android Chrome tap “Install” or “Add to Home Screen.” On iPhone Safari, tap Share and choose “Add to Home Screen.” PDFly launches full-screen straight from your home screen.',
    },
  ];

  return `
    <section class="faq-section" aria-labelledby="faq-heading" id="how-it-works-faq">
      <div class="faq-header">
        <h2 class="faq-title" id="faq-heading">How PDFly Works &amp; FAQ</h2>
        <p class="faq-overview">
          Unlike traditional PDF websites that send your documents to remote servers, PDFly processes everything right inside your browser using <strong>pdf-lib</strong> and <strong>PDF.js</strong>. That means instant results, complete privacy, and reliable offline support in your pocket.
        </p>
      </div>
      <div class="faq-list">
        ${faqs
          .map(
            (item, idx) => `
          <details class="faq-item"${idx === 0 ? ' open' : ''}>
            <summary class="faq-question">
              <span>${esc(item.q)}</span>
              <span class="faq-chevron" aria-hidden="true">${icons.chevronRight()}</span>
            </summary>
            <div class="faq-answer">
              <p>${esc(item.a)}</p>
            </div>
          </details>
        `
          )
          .join('')}
      </div>
    </section>
  `;
}

function renderToolHeader(toolId) {
  const tool = TOOL_MAP[toolId];
  const isRotateRoute = state.route === 'rotate-pdf' && toolId === 'organize';
  const displayTitle = isRotateRoute ? 'Rotate PDF' : tool.title;
  const displaySubtitle = isRotateRoute
    ? 'Rotate individual pages 90° or 180°, or turn all pages upright in one tap.'
    : tool.subtitle;
  return `
    <div class="tool-header">
      <button type="button" class="back-btn" data-action="go-home" aria-label="Back to all tools" id="back-to-home">
        ${icons.arrowLeft()}
      </button>
      <div class="tool-title-wrap">
        <span class="tool-title-badge">${icons[tool.icon]()}</span>
        <div>
          <div class="tool-heading">${esc(displayTitle)}</div>
          <p class="tool-subheading">${esc(displaySubtitle)}</p>
        </div>
      </div>
    </div>
  `;
}

function renderDropzone({ id, accept, multiple, title, hint, ctaLabel, dropKind }) {
  return `
    <div class="dropzone" data-dropzone="${dropKind}" data-trigger-input="${id}">
      <input
        id="${id}"
        type="file"
        accept="${accept}"
        ${multiple ? 'multiple' : ''}
        class="sr-only"
      />
      <span class="dropzone-icon">${icons.upload()}</span>
      <h2 class="dropzone-title">${esc(title)}</h2>
      <p class="dropzone-hint">${esc(hint)}</p>
      <button type="button" class="upload-cta" data-trigger-input="${id}">
        ${icons.plus()}
        <span>${esc(ctaLabel)}</span>
      </button>
      <span class="dropzone-privacy">
        ${icons.shieldCheck()}
        <span>Processed 100% locally on your device</span>
      </span>
    </div>
  `;
}

function renderProgressCard(progress, text) {
  const pct = Math.max(0, Math.min(100, Math.round(progress || 0)));
  return `
    <div class="progress-card" role="status" aria-live="polite">
      <div class="progress-header">
        <span class="progress-label">
          <span class="spinner" aria-hidden="true"></span>
          <span>${esc(text || 'Processing…')}</span>
        </span>
        <span class="progress-pct">${pct}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
    </div>
  `;
}

function renderError(message) {
  if (!message) return '';
  return `
    <div class="alert alert-error" role="alert">
      ${icons.alert()}
      <span>${esc(message)}</span>
    </div>
  `;
}

function renderResultCard(toolId, result, resetLabel) {
  const secs =
    result.elapsedMs < 1000
      ? `${Math.max(1, Math.round(result.elapsedMs))} ms`
      : `${(result.elapsedMs / 1000).toFixed(1)} s`;
  return `
    <div class="result-card" role="status" aria-live="polite">
      <div class="result-check-circle">${icons.check()}</div>
      <h2 class="result-title">Your PDF is ready!</h2>
      <p class="result-subtitle">${esc(result.filename)}</p>
      ${
        result.previewUrl
          ? `<div class="result-preview">
              <img src="${result.previewUrl}" alt="Preview of generated PDF first page" />
            </div>`
          : ''
      }
      <div class="result-stats">
        <span class="stat-chip">${result.pageCount} page${result.pageCount === 1 ? '' : 's'}</span>
        <span class="stat-chip">${formatBytes(result.size)}</span>
        <span class="stat-chip">Done in ${secs}</span>
      </div>
      <div class="result-actions">
        <button type="button" class="download-btn" data-action="download-result" data-tool="${toolId}" id="download-result-btn">
          ${icons.download()}
          <span>Download PDF</span>
        </button>
        <div class="result-secondary-row">
          ${
            SHARE_SUPPORTED
              ? `<button type="button" class="secondary-btn" data-action="share-result" data-tool="${toolId}">
                  ${icons.share()}
                  <span>Share</span>
                </button>`
              : ''
          }
          <button type="button" class="secondary-btn" data-action="reset-tool" data-tool="${toolId}">
            ${icons.refresh()}
            <span>${esc(resetLabel)}</span>
          </button>
        </div>
      </div>
      <div class="result-privacy-note">
        ${icons.shieldCheck()}
        <span>Created locally — never uploaded to any server</span>
      </div>
    </div>
  `;
}

/* ==================== 1. MERGE PDF ==================== */
function renderMergeView() {
  const m = state.merge;
  if (m.result) return `${renderToolHeader('merge')}${renderResultCard('merge', m.result, 'Merge more')}`;

  const totalPages = m.items.reduce((sum, it) => sum + it.pageCount, 0);
  const totalBytes = m.items.reduce((sum, it) => sum + it.size, 0);

  return `
    ${renderToolHeader('merge')}
    ${renderError(m.error)}
    ${m.busy ? renderProgressCard(m.progress, m.progressText) : ''}
    ${
      m.items.length === 0
        ? renderDropzone({
            id: 'merge-file-input',
            accept: 'application/pdf,.pdf',
            multiple: true,
            title: 'Select PDF files to merge',
            hint: 'Tap below to choose 2 or more PDFs, or drop them here.',
            ctaLabel: 'Choose PDF Files',
            dropKind: 'merge',
          })
        : `
          <div class="toolbar">
            <span class="summary-pill">${m.items.length} file${m.items.length === 1 ? '' : 's'} · ${totalPages} page${totalPages === 1 ? '' : 's'} · ${formatBytes(totalBytes)}</span>
            <div class="toolbar-group">
              <input id="merge-file-input" type="file" accept="application/pdf,.pdf" multiple class="sr-only" />
              <button type="button" class="chip-btn chip-btn-accent" data-trigger-input="merge-file-input">${icons.plus()}<span>Add PDFs</span></button>
              <button type="button" class="chip-btn" data-action="reset-tool" data-tool="merge">Clear all</button>
            </div>
          </div>

          <div class="item-list" data-reorder-list="merge">
            ${m.items
              .map(
                (item, idx) => `
              <div class="file-row" draggable="true" data-drag-kind="merge" data-index="${idx}" data-id="${item.id}">
                <span class="drag-handle" title="Drag to reorder" aria-label="Drag to reorder">${icons.grip()}</span>
                <div class="file-thumb-wrap">
                  <img src="${item.thumbnail}" alt="First page of ${esc(item.name)}" />
                  <span class="file-index-badge">${idx + 1}</span>
                </div>
                <div class="file-meta">
                  <div class="file-name">${esc(item.name)}</div>
                  <div class="file-sub">${item.pageCount} page${item.pageCount === 1 ? '' : 's'} · ${formatBytes(item.size)}</div>
                </div>
                <div class="row-actions">
                  <button type="button" class="icon-btn" data-action="move-item" data-kind="merge" data-index="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move up">${icons.arrowUp()}</button>
                  <button type="button" class="icon-btn" data-action="move-item" data-kind="merge" data-index="${idx}" data-dir="1" ${idx === m.items.length - 1 ? 'disabled' : ''} aria-label="Move down">${icons.arrowDown()}</button>
                  <button type="button" class="icon-btn is-danger" data-action="remove-item" data-kind="merge" data-index="${idx}" aria-label="Remove">${icons.trash()}</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="panel">
            <label class="field-label" for="merge-output-name">Output filename</label>
            <input id="merge-output-name" class="text-input" type="text" value="${esc(m.outputName)}" placeholder="PDFly-merged.pdf" autocomplete="off" />
            <p class="field-hint">Drag handles or use the ↑ ↓ arrows to set the exact order before merging.</p>
          </div>

          ${
            !m.busy
              ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                  <div class="sticky-meta">
                    <span class="sticky-meta-title">${m.items.length} PDF${m.items.length === 1 ? '' : 's'} ready</span>
                    <span class="sticky-meta-sub">${totalPages} total page${totalPages === 1 ? '' : 's'} · ${formatBytes(totalBytes)}</span>
                  </div>
                  <button type="button" class="primary-btn" id="merge-submit-btn" data-action="run-merge" ${m.items.length < 2 ? 'disabled' : ''}>
                    ${icons.merge()}
                    <span>${m.items.length < 2 ? 'Add at least 1 more PDF' : `Merge ${m.items.length} PDFs`}</span>
                  </button>
                </div></div>`
              : ''
          }
        `
    }
  `;
}

/* ==================== 2. SPLIT PDF ==================== */
function renderSplitView() {
  const s = state.split;
  if (s.result) return `${renderToolHeader('split')}${renderResultCard('split', s.result, 'Split another')}`;

  const selectedCount = s.selected.size;
  const pagePlaceholders = s.pageCount > 0 ? Array.from({ length: s.pageCount }, (_, i) => i + 1) : [];

  return `
    ${renderToolHeader('split')}
    ${renderError(s.error)}
    ${s.busy ? renderProgressCard(s.progress, s.progressText) : ''}
    ${
      !s.bytes
        ? renderDropzone({
            id: 'split-file-input',
            accept: 'application/pdf,.pdf',
            multiple: false,
            title: 'Select a PDF to split',
            hint: 'Preview every page thumbnail or type page ranges like 1-3, 5.',
            ctaLabel: 'Choose PDF File',
            dropKind: 'split',
          })
        : `
          <div class="toolbar">
            <span class="summary-pill">${esc(s.fileName)} · ${s.pageCount} page${s.pageCount === 1 ? '' : 's'}</span>
            <div class="toolbar-group">
              <input id="split-file-input" type="file" accept="application/pdf,.pdf" class="sr-only" />
              <button type="button" class="chip-btn" data-trigger-input="split-file-input">Change PDF</button>
            </div>
          </div>

          <div class="panel">
            <label class="field-label" for="split-range-input">Page ranges to extract</label>
            <input id="split-range-input" class="text-input ${s.rangeError ? 'is-invalid' : ''}" type="text" value="${esc(s.rangeInput)}" placeholder="e.g. 1-3, 5" autocomplete="off" />
            ${
              s.rangeError
                ? `<p class="field-hint" style="color:var(--danger-ink);font-weight:700;" role="alert">${esc(s.rangeError)}</p>`
                : `<p class="field-hint">Type ranges like <strong>1-3, 5</strong> or tap page thumbnails below.</p>`
            }
            <div class="toolbar-group" style="margin-top:12px;">
              <button type="button" class="chip-btn" data-action="split-select" data-mode="all">Select All</button>
              <button type="button" class="chip-btn" data-action="split-select" data-mode="odd">Odd</button>
              <button type="button" class="chip-btn" data-action="split-select" data-mode="even">Even</button>
              <button type="button" class="chip-btn" data-action="split-select" data-mode="clear">Clear</button>
            </div>
          </div>

          ${
            s.loadingThumbs
              ? `<div class="alert alert-info" id="split-thumb-status" role="status"><span class="spinner" aria-hidden="true"></span><span>Rendering page thumbnails… <span id="split-thumb-pct">${s.thumbProgress}%</span></span></div>`
              : ''
          }

          <div class="page-grid" aria-label="PDF page thumbnails">
            ${pagePlaceholders
              .map((pageNum) => {
                const pageObj = s.pages[pageNum - 1];
                const isSelected = s.selected.has(pageNum);
                return `
                  <button type="button" class="page-card is-selectable ${isSelected ? 'is-selected' : ''}" data-action="toggle-split-page" data-page="${pageNum}" aria-pressed="${isSelected ? 'true' : 'false'}">
                    <div class="page-preview-box" data-split-thumb="${pageNum}">
                      ${pageObj?.thumbnail ? `<img src="${pageObj.thumbnail}" alt="Page ${pageNum}" />` : `<span class="page-placeholder" aria-hidden="true"></span>`}
                      <span class="select-check">${icons.check()}</span>
                    </div>
                    <div class="page-card-footer">
                      <span class="page-num">Page ${pageNum}</span>
                      <span style="font-size:0.74rem;font-weight:700;color:${isSelected ? 'var(--split)' : 'var(--ink-muted)'};">${isSelected ? 'Selected' : 'Tap'}</span>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="panel" style="margin-top:14px;">
            <label class="field-label" for="split-output-name">Output filename</label>
            <input id="split-output-name" class="text-input" type="text" value="${esc(s.outputName)}" placeholder="PDFly-split.pdf" autocomplete="off" />
          </div>

          ${
            !s.busy
              ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                  <div class="sticky-meta">
                    <span class="sticky-meta-title">${selectedCount} of ${s.pageCount} page${s.pageCount === 1 ? '' : 's'} selected</span>
                    <span class="sticky-meta-sub">${s.rangeInput ? esc(s.rangeInput) : 'Tap pages or enter a range'}</span>
                  </div>
                  <button type="button" class="primary-btn" id="split-submit-btn" data-action="run-split" ${selectedCount === 0 || s.rangeError ? 'disabled' : ''}>
                    ${icons.split()}
                    <span>${selectedCount === 0 ? 'Select pages to extract' : `Extract ${selectedCount} Page${selectedCount === 1 ? '' : 's'}`}</span>
                  </button>
                </div></div>`
              : ''
          }
        `
    }
  `;
}

/* ==================== 3. IMAGES TO PDF ==================== */
function renderImagesView() {
  const im = state.images;
  if (im.result) return `${renderToolHeader('images')}${renderResultCard('images', im.result, 'Convert more')}`;

  return `
    ${renderToolHeader('images')}
    ${renderError(im.error)}
    ${im.busy ? renderProgressCard(im.progress, im.progressText) : ''}
    ${
      im.items.length === 0
        ? renderDropzone({
            id: 'images-file-input',
            accept: 'image/jpeg,image/png,.jpg,.jpeg,.png',
            multiple: true,
            title: 'Select JPG or PNG photos',
            hint: 'Add one or more photos from your gallery or camera, then reorder freely.',
            ctaLabel: 'Choose Photos',
            dropKind: 'images',
          })
        : `
          <div class="toolbar">
            <span class="summary-pill">${im.items.length} image${im.items.length === 1 ? '' : 's'}</span>
            <div class="toolbar-group">
              <input id="images-file-input" type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple class="sr-only" />
              <button type="button" class="chip-btn chip-btn-accent" data-trigger-input="images-file-input">${icons.plus()}<span>Add Photos</span></button>
              <button type="button" class="chip-btn" data-action="reset-tool" data-tool="images">Clear all</button>
            </div>
          </div>

          <div class="panel">
            <div class="options-grid">
              <div>
                <span class="field-label">Orientation</span>
                <div class="segmented" role="group" aria-label="Page orientation">
                  <button type="button" class="segmented-btn ${im.orientation === 'portrait' ? 'is-active' : ''}" data-action="set-img-opt" data-key="orientation" data-val="portrait">${icons.portrait()}<span>Portrait</span></button>
                  <button type="button" class="segmented-btn ${im.orientation === 'landscape' ? 'is-active' : ''}" data-action="set-img-opt" data-key="orientation" data-val="landscape">${icons.landscape()}<span>Landscape</span></button>
                </div>
              </div>
              <div>
                <span class="field-label">Page size</span>
                <div class="segmented" role="group" aria-label="Page size">
                  <button type="button" class="segmented-btn ${im.pageSize === 'a4' ? 'is-active' : ''}" data-action="set-img-opt" data-key="pageSize" data-val="a4">A4</button>
                  <button type="button" class="segmented-btn ${im.pageSize === 'letter' ? 'is-active' : ''}" data-action="set-img-opt" data-key="pageSize" data-val="letter">Letter</button>
                  <button type="button" class="segmented-btn ${im.pageSize === 'fit' ? 'is-active' : ''}" data-action="set-img-opt" data-key="pageSize" data-val="fit">Fit</button>
                </div>
              </div>
              <div>
                <span class="field-label">Margins</span>
                <div class="segmented" role="group" aria-label="Margins">
                  <button type="button" class="segmented-btn ${im.margin === 'none' ? 'is-active' : ''}" data-action="set-img-opt" data-key="margin" data-val="none">None</button>
                  <button type="button" class="segmented-btn ${im.margin === 'small' ? 'is-active' : ''}" data-action="set-img-opt" data-key="margin" data-val="small">Small</button>
                  <button type="button" class="segmented-btn ${im.margin === 'normal' ? 'is-active' : ''}" data-action="set-img-opt" data-key="margin" data-val="normal">Wide</button>
                </div>
              </div>
            </div>
          </div>

          <div class="item-list" data-reorder-list="images">
            ${im.items
              .map(
                (item, idx) => `
              <div class="file-row" draggable="true" data-drag-kind="images" data-index="${idx}" data-id="${item.id}">
                <span class="drag-handle" title="Drag to reorder" aria-label="Drag to reorder">${icons.grip()}</span>
                <div class="file-thumb-wrap">
                  <img src="${item.url}" alt="${esc(item.name)}" style="transform:rotate(${item.rotation}deg);" />
                  <span class="file-index-badge">${idx + 1}</span>
                </div>
                <div class="file-meta">
                  <div class="file-name">${esc(item.name)}</div>
                  <div class="file-sub">${formatBytes(item.size)}${item.rotation ? ` · ${item.rotation}°` : ''}</div>
                </div>
                <div class="row-actions">
                  <button type="button" class="icon-btn" data-action="rotate-image-item" data-index="${idx}" aria-label="Rotate 90 degrees">${icons.rotateCw()}</button>
                  <button type="button" class="icon-btn" data-action="move-item" data-kind="images" data-index="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move up">${icons.arrowUp()}</button>
                  <button type="button" class="icon-btn" data-action="move-item" data-kind="images" data-index="${idx}" data-dir="1" ${idx === im.items.length - 1 ? 'disabled' : ''} aria-label="Move down">${icons.arrowDown()}</button>
                  <button type="button" class="icon-btn is-danger" data-action="remove-item" data-kind="images" data-index="${idx}" aria-label="Remove">${icons.trash()}</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="panel">
            <label class="field-label" for="images-output-name">Output filename</label>
            <input id="images-output-name" class="text-input" type="text" value="${esc(im.outputName)}" placeholder="PDFly-images.pdf" autocomplete="off" />
          </div>

          ${
            !im.busy
              ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                  <div class="sticky-meta">
                    <span class="sticky-meta-title">${im.items.length} photo${im.items.length === 1 ? '' : 's'} ready</span>
                    <span class="sticky-meta-sub">${im.orientation === 'landscape' ? 'Landscape' : 'Portrait'} · ${im.pageSize.toUpperCase()}</span>
                  </div>
                  <button type="button" class="primary-btn" id="images-submit-btn" data-action="run-images">
                    ${icons.images()}
                    <span>Create PDF (${im.items.length} ${im.items.length === 1 ? 'page' : 'pages'})</span>
                  </button>
                </div></div>`
              : ''
          }
        `
    }
  `;
}

/* ==================== 4. ORGANIZE & ROTATE ==================== */
function renderOrganizeView() {
  const o = state.organize;
  if (o.result) return `${renderToolHeader('organize')}${renderResultCard('organize', o.result, 'Edit another')}`;

  const keptCount = o.pages.filter((p) => !p.deleted).length;
  const deletedCount = o.pages.length - keptCount;
  const rotatedCount = o.pages.filter((p) => !p.deleted && p.rotationDelta !== 0).length;

  return `
    ${renderToolHeader('organize')}
    ${renderError(o.error)}
    ${o.busy ? renderProgressCard(o.progress, o.progressText) : ''}
    ${
      !o.bytes
        ? renderDropzone({
            id: 'organize-file-input',
            accept: 'application/pdf,.pdf',
            multiple: false,
            title: 'Select a PDF to organize',
            hint: 'Rotate individual pages 90°, reorder them, or delete unwanted pages.',
            ctaLabel: 'Choose PDF File',
            dropKind: 'organize',
          })
        : `
          <div class="toolbar">
            <span class="summary-pill">${keptCount} kept${deletedCount ? ` · ${deletedCount} removed` : ''}${rotatedCount ? ` · ${rotatedCount} rotated` : ''}</span>
            <div class="toolbar-group">
              <button type="button" class="chip-btn chip-btn-accent" data-action="org-rotate-all">${icons.rotateCw()}<span>Rotate All +90°</span></button>
              <button type="button" class="chip-btn" data-action="org-reset-edits">Reset edits</button>
              <input id="organize-file-input" type="file" accept="application/pdf,.pdf" class="sr-only" />
              <button type="button" class="chip-btn" data-trigger-input="organize-file-input">Change PDF</button>
            </div>
          </div>

          ${
            o.loadingThumbs
              ? `<div class="alert alert-info" id="org-thumb-status" role="status"><span class="spinner" aria-hidden="true"></span><span>Rendering page thumbnails… <span id="org-thumb-pct">${o.thumbProgress}%</span></span></div>`
              : ''
          }

          <div class="page-grid" aria-label="PDF pages to organize and rotate">
            ${o.pages
              .map((pg, idx) => {
                const displayRot = ((pg.rotationDelta % 360) + 360) % 360;
                return `
                  <div class="page-card ${pg.deleted ? 'is-deleted' : ''}" draggable="true" data-drag-kind="organize" data-index="${idx}" data-id="${pg.id}">
                    <div class="page-preview-box" data-org-thumb="${pg.originalPage}">
                      ${pg.thumbnail ? `<img src="${pg.thumbnail}" alt="Page ${pg.originalPage}" style="transform:rotate(${pg.rotationDelta}deg);" />` : `<span class="page-placeholder" aria-hidden="true"></span>`}
                      ${displayRot !== 0 ? `<span class="rotate-badge">${displayRot}°</span>` : ''}
                      ${pg.deleted ? `<div class="deleted-overlay-label"><span>REMOVED</span></div>` : ''}
                    </div>
                    <div class="page-card-footer">
                      <span class="page-num">Page ${pg.originalPage}</span>
                      <span style="font-size:0.72rem;font-weight:700;color:var(--ink-muted);">#${idx + 1}</span>
                    </div>
                    ${
                      pg.deleted
                        ? `<div class="page-controls" style="grid-template-columns:1fr;"><button type="button" class="page-ctrl-btn is-restore" data-action="org-toggle-delete" data-index="${idx}">${icons.undo()}<span>Restore Page</span></button></div>`
                        : `<div class="page-controls">
                            <button type="button" class="page-ctrl-btn" data-action="org-rotate" data-index="${idx}" data-delta="-90" aria-label="Rotate left">${icons.rotateCcw()}</button>
                            <button type="button" class="page-ctrl-btn" data-action="org-rotate" data-index="${idx}" data-delta="90" aria-label="Rotate right">${icons.rotateCw()}</button>
                            <button type="button" class="page-ctrl-btn" data-action="move-item" data-kind="organize" data-index="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move earlier">${icons.chevronLeft()}</button>
                            <button type="button" class="page-ctrl-btn is-danger" data-action="org-toggle-delete" data-index="${idx}" aria-label="Delete page">${icons.trash()}</button>
                          </div>
                          <div class="page-reorder-row">
                            <button type="button" class="mini-move-btn" data-action="move-item" data-kind="organize" data-index="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''}>${icons.chevronLeft()} Prev</button>
                            <button type="button" class="mini-move-btn" data-action="move-item" data-kind="organize" data-index="${idx}" data-dir="1" ${idx === o.pages.length - 1 ? 'disabled' : ''}>Next ${icons.chevronRight()}</button>
                          </div>`
                    }
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="panel" style="margin-top:14px;">
            <label class="field-label" for="org-output-name">Output filename</label>
            <input id="org-output-name" class="text-input" type="text" value="${esc(o.outputName)}" placeholder="PDFly-organized.pdf" autocomplete="off" />
          </div>

          ${
            !o.busy
              ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                  <div class="sticky-meta">
                    <span class="sticky-meta-title">${keptCount} page${keptCount === 1 ? '' : 's'} will be saved</span>
                    <span class="sticky-meta-sub">${deletedCount ? `${deletedCount} deleted · ` : ''}${rotatedCount} rotated</span>
                  </div>
                  <button type="button" class="primary-btn" id="org-submit-btn" data-action="run-organize" ${keptCount === 0 ? 'disabled' : ''}>
                    ${icons.organize()}
                    <span>${keptCount === 0 ? 'Restore at least 1 page' : 'Save Updated PDF'}</span>
                  </button>
                </div></div>`
              : ''
          }
        `
    }
  `;
}

/* ==================== 5. PDF TO IMAGES ==================== */
function renderPdfToImagesView() {
  const p = state.pdfToImages;
  const hasExport = p.exported.length > 0;
  const totalImgBytes = p.exported.reduce((sum, it) => sum + it.size, 0);

  return `
    ${renderToolHeader('pdf-to-images')}
    ${renderError(p.error)}
    ${p.busy ? renderProgressCard(p.progress, p.progressText) : ''}
    ${
      !p.bytes
        ? renderDropzone({
            id: 'p2i-file-input',
            accept: 'application/pdf,.pdf',
            multiple: false,
            title: 'Select a PDF to convert',
            hint: 'Turn every page into high-quality PNG or JPG images locally.',
            ctaLabel: 'Choose PDF File',
            dropKind: 'pdf-to-images',
          })
        : hasExport
          ? `
            <div class="result-card" style="margin-bottom:16px;">
              <div class="result-check-circle">${icons.check()}</div>
              <h2 class="result-title">${p.exported.length} Image${p.exported.length === 1 ? '' : 's'} Ready!</h2>
              <p class="result-subtitle">${p.format.toUpperCase()} · ${formatBytes(totalImgBytes)} total</p>
              <div class="result-actions">
                <button type="button" class="download-btn" id="p2i-download-zip-btn" data-action="p2i-download-zip" ${p.zipping ? 'disabled' : ''}>
                  ${icons.archive()}
                  <span>${p.zipping ? 'Building ZIP…' : p.exported.length === 1 ? `Download ${p.format.toUpperCase()}` : `Download All (${p.exported.length} in ZIP)`}</span>
                </button>
                <div class="result-secondary-row">
                  <button type="button" class="secondary-btn" data-action="reset-tool" data-tool="pdf-to-images">
                    ${icons.refresh()}
                    <span>Convert another</span>
                  </button>
                </div>
              </div>
              <div class="result-privacy-note">
                ${icons.shieldCheck()}
                <span>Rendered locally — never uploaded to any server</span>
              </div>
            </div>

            <div class="page-grid" aria-label="Exported images">
              ${p.exported
                .map(
                  (img, idx) => `
                <div class="export-img-card">
                  <div class="page-preview-box">
                    <img src="${img.url}" alt="Page ${img.pageNumber}" />
                  </div>
                  <div class="page-card-footer">
                    <span class="page-num">Page ${img.pageNumber}</span>
                    <span style="font-size:0.72rem;font-weight:700;color:var(--ink-muted);">${img.width}×${img.height}</span>
                  </div>
                  <button type="button" class="export-dl-btn" data-action="p2i-download-one" data-index="${idx}">
                    ${icons.download()}
                    <span>${p.format.toUpperCase()} · ${formatBytes(img.size)}</span>
                  </button>
                </div>
              `
                )
                .join('')}
            </div>
          `
          : `
            <div class="toolbar">
              <span class="summary-pill">${esc(p.fileName)} · ${p.pageCount} page${p.pageCount === 1 ? '' : 's'}</span>
              <div class="toolbar-group">
                <input id="p2i-file-input" type="file" accept="application/pdf,.pdf" class="sr-only" />
                <button type="button" class="chip-btn" data-trigger-input="p2i-file-input">Change PDF</button>
              </div>
            </div>

            <div class="panel">
              <div class="options-grid-2">
                <div>
                  <span class="field-label">Image format</span>
                  <div class="segmented" role="group" aria-label="Image format">
                    <button type="button" class="segmented-btn ${p.format === 'png' ? 'is-active' : ''}" data-action="set-p2i-opt" data-key="format" data-val="png">PNG (Crisp)</button>
                    <button type="button" class="segmented-btn ${p.format === 'jpg' ? 'is-active' : ''}" data-action="set-p2i-opt" data-key="format" data-val="jpg">JPG (Smaller)</button>
                  </div>
                </div>
                <div>
                  <span class="field-label">Resolution</span>
                  <div class="segmented" role="group" aria-label="Image resolution">
                    <button type="button" class="segmented-btn ${p.scale === 1.5 ? 'is-active' : ''}" data-action="set-p2i-opt" data-key="scale" data-val="1.5">1.5×</button>
                    <button type="button" class="segmented-btn ${p.scale === 2 ? 'is-active' : ''}" data-action="set-p2i-opt" data-key="scale" data-val="2">2× High</button>
                    <button type="button" class="segmented-btn ${p.scale === 3 ? 'is-active' : ''}" data-action="set-p2i-opt" data-key="scale" data-val="3">3× Ultra</button>
                  </div>
                </div>
              </div>
              <p class="field-hint">All ${p.pageCount} page${p.pageCount === 1 ? '' : 's'} will render cleanly on your device. Download individually or all together as a ZIP archive.</p>
            </div>

            ${
              !p.busy
                ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                    <div class="sticky-meta">
                      <span class="sticky-meta-title">${p.pageCount} page${p.pageCount === 1 ? '' : 's'} to ${p.format.toUpperCase()}</span>
                      <span class="sticky-meta-sub">${p.scale}× crisp resolution</span>
                    </div>
                    <button type="button" class="primary-btn" id="p2i-submit-btn" data-action="run-p2i">
                      ${icons.pdfToImages()}
                      <span>Convert to ${p.format.toUpperCase()}</span>
                    </button>
                  </div></div>`
                : ''
            }
          `
    }
  `;
}

/* ==================== 6. SIGN PDF ==================== */
function renderSignView() {
  const sg = state.sign;
  if (sg.result) return `${renderToolHeader('sign')}${renderResultCard('sign', sg.result, 'Sign another')}`;

  const activeThumb = sg.pages[sg.targetPage - 1]?.thumbnail || '';
  const hasSignature = Boolean(sg.sigPreviewUrl);

  return `
    ${renderToolHeader('sign')}
    ${renderError(sg.error)}
    ${sg.busy ? renderProgressCard(sg.progress, sg.progressText) : ''}
    ${
      !sg.bytes
        ? renderDropzone({
            id: 'sign-file-input',
            accept: 'application/pdf,.pdf',
            multiple: false,
            title: 'Select a PDF to sign',
            hint: 'Draw or type your signature, place it on any page, and download.',
            ctaLabel: 'Choose PDF File',
            dropKind: 'sign',
          })
        : `
          <div class="toolbar">
            <span class="summary-pill">${esc(sg.fileName)} · ${sg.pageCount} page${sg.pageCount === 1 ? '' : 's'}</span>
            <div class="toolbar-group">
              <input id="sign-file-input" type="file" accept="application/pdf,.pdf" class="sr-only" />
              <button type="button" class="chip-btn" data-trigger-input="sign-file-input">Change PDF</button>
            </div>
          </div>

          <div class="panel">
            <div class="toolbar" style="margin-bottom:10px;">
              <span class="field-label" style="margin:0;">1. Create your signature</span>
              <div class="swatch-row" aria-label="Ink color">
                ${['#0F172A', '#1E3A8A', '#B91C1C']
                  .map(
                    (c) => `<button type="button" class="swatch-btn ${sg.inkColor === c ? 'is-active' : ''}" style="background:${c};" data-action="sig-color" data-color="${c}" aria-label="Ink color ${c}"></button>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="segmented" style="margin-bottom:12px;">
              <button type="button" class="segmented-btn ${sg.mode === 'draw' ? 'is-active' : ''}" data-action="sig-mode" data-mode="draw">${icons.pen()}<span>Draw</span></button>
              <button type="button" class="segmented-btn ${sg.mode === 'type' ? 'is-active' : ''}" data-action="sig-mode" data-mode="type">${icons.type()}<span>Type</span></button>
            </div>

            ${
              sg.mode === 'draw'
                ? `
                  <div class="sig-pad-wrap ${sg.strokes.length ? 'has-ink' : ''}" id="sig-pad-wrap">
                    <canvas class="sig-canvas" id="sig-canvas" aria-label="Signature drawing pad"></canvas>
                  </div>
                  <div class="toolbar-group" style="margin-top:10px;">
                    <button type="button" class="chip-btn" data-action="sig-undo" ${sg.strokes.length ? '' : 'disabled'}>${icons.undo()}<span>Undo</span></button>
                    <button type="button" class="chip-btn" data-action="sig-clear" ${sg.strokes.length ? '' : 'disabled'}>${icons.trash()}<span>Clear</span></button>
                  </div>
                `
                : `
                  <input id="sig-type-input" class="text-input" type="text" value="${esc(sg.typedText)}" placeholder="Type your full name…" autocomplete="name" />
                  <div class="sig-style-grid">
                    ${Object.entries(SIG_FONT_SPECS)
                      .map(
                        ([key, spec]) => `
                      <button type="button" class="sig-style-btn ${spec.cls} ${sg.typedStyle === Number(key) ? 'is-active' : ''}" style="color:${sg.inkColor};" data-action="sig-style" data-style="${key}">
                        ${esc(sg.typedText || spec.label)}
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                `
            }
          </div>

          <div class="panel">
            <div class="options-grid-2">
              <div>
                <label class="field-label" for="sign-page-select">2. Choose page</label>
                <select id="sign-page-select" class="select-input">
                  ${Array.from({ length: sg.pageCount }, (_, i) => `<option value="${i + 1}" ${sg.targetPage === i + 1 ? 'selected' : ''}>Page ${i + 1}</option>`).join('')}
                </select>
              </div>
              <div>
                <span class="field-label">Quick position</span>
                <div class="segmented">
                  <button type="button" class="segmented-btn ${Math.abs(sg.xNorm - 0.25) < 0.05 ? 'is-active' : ''}" data-action="sig-pos" data-x="0.25" data-y="0.84">Left</button>
                  <button type="button" class="segmented-btn ${Math.abs(sg.xNorm - 0.5) < 0.05 ? 'is-active' : ''}" data-action="sig-pos" data-x="0.5" data-y="0.84">Center</button>
                  <button type="button" class="segmented-btn ${Math.abs(sg.xNorm - 0.72) < 0.05 ? 'is-active' : ''}" data-action="sig-pos" data-x="0.72" data-y="0.84">Right</button>
                </div>
              </div>
            </div>
            <div style="margin-top:12px;">
              <label class="field-label" for="sig-size-range">Signature size</label>
              <div class="range-row">
                <input id="sig-size-range" class="range-input" type="range" min="15" max="55" value="${Math.round(sg.sigWidthNorm * 100)}" />
                <span class="range-value" id="sig-size-val">${Math.round(sg.sigWidthNorm * 100)}%</span>
              </div>
            </div>
          </div>

          <div class="preview-stage-card">
            <div class="preview-stage-label">Tap anywhere on Page ${sg.targetPage} to move your signature</div>
            <div class="preview-page-frame is-clickable" id="sign-preview-frame">
              ${
                activeThumb
                  ? `<img src="${activeThumb}" alt="Preview of page ${sg.targetPage}" id="sign-preview-page-img" />`
                  : `<div style="width:220px;height:290px;display:flex;align-items:center;justify-content:center;"><span class="spinner"></span></div>`
              }
              ${
                hasSignature
                  ? `<img src="${sg.sigPreviewUrl}" alt="Signature preview" class="sig-overlay-img" id="sig-overlay-img" style="left:${sg.xNorm * 100}%;top:${sg.yNorm * 100}%;width:${sg.sigWidthNorm * 100}%;" />`
                  : ''
              }
            </div>
          </div>

          <div class="panel">
            <label class="field-label" for="sign-output-name">Output filename</label>
            <input id="sign-output-name" class="text-input" type="text" value="${esc(sg.outputName)}" placeholder="PDFly-signed.pdf" autocomplete="off" />
          </div>

          ${
            !sg.busy
              ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                  <div class="sticky-meta">
                    <span class="sticky-meta-title">Page ${sg.targetPage} of ${sg.pageCount}</span>
                    <span class="sticky-meta-sub">${hasSignature ? 'Tap page preview to adjust' : 'Draw or type your signature'}</span>
                  </div>
                  <button type="button" class="primary-btn" id="sign-submit-btn" data-action="run-sign" ${hasSignature ? '' : 'disabled'}>
                    ${icons.sign()}
                    <span>${hasSignature ? 'Apply Signature & Save' : 'Create Signature First'}</span>
                  </button>
                </div></div>`
              : ''
          }
        `
    }
  `;
}

/* ==================== 7. ADD PAGE NUMBERS ==================== */
function renderPageNumbersPreviewStyle(pn) {
  const pct = Math.max(2, (pn.margin / 600) * 100);
  const parts = [];
  if (pn.position.startsWith('top')) parts.push(`top:${pct.toFixed(1)}%`);
  else parts.push(`bottom:${pct.toFixed(1)}%`);
  if (pn.position.endsWith('left')) parts.push(`left:${pct.toFixed(1)}%`);
  else if (pn.position.endsWith('right')) parts.push(`right:${pct.toFixed(1)}%`);
  else parts.push('left:50%;transform:translateX(-50%)');
  parts.push(`color:${pn.color}`);
  parts.push(`font-size:${Math.max(8, Math.round(pn.fontSize * 0.72))}px`);
  return parts.join(';');
}

function renderPageNumbersView() {
  const pn = state.pageNumbers;
  if (pn.result) return `${renderToolHeader('page-numbers')}${renderResultCard('page-numbers', pn.result, 'Number another')}`;

  const samplePageIdx = pn.skipFirst && pn.pageCount > 1 ? 2 : 1;
  const sampleDisplay = pn.startNumber + (samplePageIdx - 1);
  const sampleTotal = pn.startNumber + Math.max(1, pn.pageCount) - 1;
  const sampleText = pn.skipFirst && pn.pageCount === 1
    ? '(skipped)'
    : formatPageNumberLabel(sampleDisplay, sampleTotal, pn.format);

  return `
    ${renderToolHeader('page-numbers')}
    ${renderError(pn.error)}
    ${pn.busy ? renderProgressCard(pn.progress, pn.progressText) : ''}
    ${
      !pn.bytes
        ? renderDropzone({
            id: 'pn-file-input',
            accept: 'application/pdf,.pdf',
            multiple: false,
            title: 'Select a PDF to number',
            hint: 'Add clean, consistent page numbers to every page.',
            ctaLabel: 'Choose PDF File',
            dropKind: 'page-numbers',
          })
        : `
          <div class="toolbar">
            <span class="summary-pill">${esc(pn.fileName)} · ${pn.pageCount} page${pn.pageCount === 1 ? '' : 's'}</span>
            <div class="toolbar-group">
              <input id="pn-file-input" type="file" accept="application/pdf,.pdf" class="sr-only" />
              <button type="button" class="chip-btn" data-trigger-input="pn-file-input">Change PDF</button>
            </div>
          </div>

          <div class="preview-stage-card">
            <div class="preview-stage-label">Live preview · ${pn.skipFirst ? 'Sample interior page' : 'Page 1'}</div>
            <div class="preview-page-frame">
              ${pn.previewUrl ? `<img src="${pn.previewUrl}" alt="PDF page preview" />` : `<div style="width:200px;height:260px;"></div>`}
              <span class="page-num-overlay" id="pn-live-label" style="${renderPageNumbersPreviewStyle(pn)}">${esc(sampleText)}</span>
            </div>
          </div>

          <div class="panel">
            <span class="field-label">Position</span>
            <div class="toolbar-group" style="margin-bottom:14px;">
              ${[
                ['bottom-center', 'Bottom Center'],
                ['bottom-right', 'Bottom Right'],
                ['bottom-left', 'Bottom Left'],
                ['top-center', 'Top Center'],
                ['top-right', 'Top Right'],
              ]
                .map(
                  ([val, label]) => `<button type="button" class="chip-btn ${pn.position === val ? 'is-active' : ''}" data-action="set-pn-opt" data-key="position" data-val="${val}">${label}</button>`
                )
                .join('')}
            </div>

            <span class="field-label">Format</span>
            <div class="toolbar-group" style="margin-bottom:14px;">
              ${[
                ['number', '1, 2, 3'],
                ['page-only', 'Page 1'],
                ['fraction', '1 / N'],
                ['page-of', 'Page 1 of N'],
              ]
                .map(
                  ([val, label]) => `<button type="button" class="chip-btn ${pn.format === val ? 'is-active' : ''}" data-action="set-pn-opt" data-key="format" data-val="${val}">${label}</button>`
                )
                .join('')}
            </div>

            <div class="options-grid-2">
              <div>
                <label class="field-label" for="pn-size-range">Text size</label>
                <div class="range-row">
                  <input id="pn-size-range" class="range-input" type="range" min="9" max="20" value="${pn.fontSize}" />
                  <span class="range-value" id="pn-size-val">${pn.fontSize} pt</span>
                </div>
              </div>
              <div>
                <label class="field-label" for="pn-start-input">Start numbering at</label>
                <input id="pn-start-input" class="text-input" type="number" min="1" max="9999" value="${pn.startNumber}" />
              </div>
            </div>

            <div class="toolbar" style="margin-top:14px;margin-bottom:0;">
              <div>
                <span class="field-label">Color</span>
                <div class="swatch-row">
                  ${['#334155', '#0F172A', '#64748B', '#1D4ED8']
                    .map(
                      (c) => `<button type="button" class="swatch-btn ${pn.color === c ? 'is-active' : ''}" style="background:${c};" data-action="set-pn-opt" data-key="color" data-val="${c}" aria-label="Color ${c}"></button>`
                    )
                    .join('')}
                </div>
              </div>
            </div>

            <label class="toggle-row" style="margin-top:14px;">
              <span class="toggle-row-text">
                <span class="toggle-row-title">Skip first page (cover)</span>
                <span class="toggle-row-sub">Leave page 1 unnumbered</span>
              </span>
              <input id="pn-skip-first" type="checkbox" ${pn.skipFirst ? 'checked' : ''} />
            </label>
          </div>

          <div class="panel">
            <label class="field-label" for="pn-output-name">Output filename</label>
            <input id="pn-output-name" class="text-input" type="text" value="${esc(pn.outputName)}" placeholder="PDFly-numbered.pdf" autocomplete="off" />
          </div>

          ${
            !pn.busy
              ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                  <div class="sticky-meta">
                    <span class="sticky-meta-title">${pn.skipFirst ? Math.max(0, pn.pageCount - 1) : pn.pageCount} page${pn.pageCount === 1 ? '' : 's'} numbered</span>
                    <span class="sticky-meta-sub">Format: ${esc(sampleText)}</span>
                  </div>
                  <button type="button" class="primary-btn" id="pn-submit-btn" data-action="run-pn">
                    ${icons.pageNumbers()}
                    <span>Add Page Numbers</span>
                  </button>
                </div></div>`
              : ''
          }
        `
    }
  `;
}

/* ==================== 8. ADD WATERMARK ==================== */
function renderWatermarkOverlay(wm) {
  const txt = esc(wm.text || 'WATERMARK');
  const alpha = (wm.opacity / 100).toFixed(2);
  const previewPx = Math.max(10, Math.round(wm.fontSize * 0.48));
  if (wm.style === 'grid') {
    const tilePx = Math.max(8, Math.round(previewPx * 0.5));
    return `
      <div class="wm-grid-overlay" id="wm-live-overlay">
        ${Array.from({ length: 9 }, () => `<span class="wm-overlay-text" style="color:${wm.color};opacity:${alpha};font-size:${tilePx}px;">${txt}</span>`).join('')}
      </div>
    `;
  }
  const rot = wm.style === 'horizontal' ? 0 : -45;
  return `
    <div class="wm-overlay" id="wm-live-overlay">
      <span class="wm-overlay-text" style="color:${wm.color};opacity:${alpha};font-size:${previewPx}px;transform:rotate(${rot}deg);">${txt}</span>
    </div>
  `;
}

function renderWatermarkView() {
  const wm = state.watermark;
  if (wm.result) return `${renderToolHeader('watermark')}${renderResultCard('watermark', wm.result, 'Watermark another')}`;

  return `
    ${renderToolHeader('watermark')}
    ${renderError(wm.error)}
    ${wm.busy ? renderProgressCard(wm.progress, wm.progressText) : ''}
    ${
      !wm.bytes
        ? renderDropzone({
            id: 'wm-file-input',
            accept: 'application/pdf,.pdf',
            multiple: false,
            title: 'Select a PDF to watermark',
            hint: 'Stamp CONFIDENTIAL, DRAFT, or any custom text across every page.',
            ctaLabel: 'Choose PDF File',
            dropKind: 'watermark',
          })
        : `
          <div class="toolbar">
            <span class="summary-pill">${esc(wm.fileName)} · ${wm.pageCount} page${wm.pageCount === 1 ? '' : 's'}</span>
            <div class="toolbar-group">
              <input id="wm-file-input" type="file" accept="application/pdf,.pdf" class="sr-only" />
              <button type="button" class="chip-btn" data-trigger-input="wm-file-input">Change PDF</button>
            </div>
          </div>

          <div class="preview-stage-card">
            <div class="preview-stage-label">Live watermark preview · Page 1</div>
            <div class="preview-page-frame" id="wm-preview-frame">
              ${wm.previewUrl ? `<img src="${wm.previewUrl}" alt="PDF page preview" />` : `<div style="width:200px;height:260px;"></div>`}
              ${renderWatermarkOverlay(wm)}
            </div>
          </div>

          <div class="panel">
            <label class="field-label" for="wm-text-input">Watermark text</label>
            <input id="wm-text-input" class="text-input" type="text" value="${esc(wm.text)}" placeholder="CONFIDENTIAL" maxlength="40" autocomplete="off" />
            <div class="toolbar-group" style="margin-top:10px;margin-bottom:14px;">
              ${['CONFIDENTIAL', 'DRAFT', 'COPY', 'SAMPLE', 'FINAL']
                .map(
                  (preset) => `<button type="button" class="chip-btn ${wm.text === preset ? 'is-active' : ''}" data-action="wm-preset" data-text="${preset}">${preset}</button>`
                )
                .join('')}
            </div>

            <div class="options-grid-2">
              <div>
                <label class="field-label" for="wm-opacity-range">Opacity</label>
                <div class="range-row">
                  <input id="wm-opacity-range" class="range-input" type="range" min="8" max="80" value="${wm.opacity}" />
                  <span class="range-value" id="wm-opacity-val">${wm.opacity}%</span>
                </div>
              </div>
              <div>
                <label class="field-label" for="wm-size-range">Text size</label>
                <div class="range-row">
                  <input id="wm-size-range" class="range-input" type="range" min="24" max="110" value="${wm.fontSize}" />
                  <span class="range-value" id="wm-size-val">${wm.fontSize} pt</span>
                </div>
              </div>
            </div>

            <div class="options-grid-2" style="margin-top:14px;">
              <div>
                <span class="field-label">Layout</span>
                <div class="segmented">
                  <button type="button" class="segmented-btn ${wm.style === 'diagonal' ? 'is-active' : ''}" data-action="set-wm-opt" data-key="style" data-val="diagonal">Diagonal</button>
                  <button type="button" class="segmented-btn ${wm.style === 'horizontal' ? 'is-active' : ''}" data-action="set-wm-opt" data-key="style" data-val="horizontal">Flat</button>
                  <button type="button" class="segmented-btn ${wm.style === 'grid' ? 'is-active' : ''}" data-action="set-wm-opt" data-key="style" data-val="grid">Tiled</button>
                </div>
              </div>
              <div>
                <span class="field-label">Color</span>
                <div class="swatch-row">
                  ${['#475569', '#DC2626', '#2563EB', '#0F172A']
                    .map(
                      (c) => `<button type="button" class="swatch-btn ${wm.color === c ? 'is-active' : ''}" style="background:${c};" data-action="set-wm-opt" data-key="color" data-val="${c}" aria-label="Watermark color ${c}"></button>`
                    )
                    .join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="panel">
            <label class="field-label" for="wm-output-name">Output filename</label>
            <input id="wm-output-name" class="text-input" type="text" value="${esc(wm.outputName)}" placeholder="PDFly-watermarked.pdf" autocomplete="off" />
          </div>

          ${
            !wm.busy
              ? `<div class="sticky-bar"><div class="sticky-bar-inner">
                  <div class="sticky-meta">
                    <span class="sticky-meta-title">${wm.pageCount} page${wm.pageCount === 1 ? '' : 's'}</span>
                    <span class="sticky-meta-sub">${esc(wm.text || 'Watermark')} · ${wm.opacity}% opacity</span>
                  </div>
                  <button type="button" class="primary-btn" id="wm-submit-btn" data-action="run-wm" ${wm.text.trim() ? '' : 'disabled'}>
                    ${icons.watermark()}
                    <span>Apply Watermark</span>
                  </button>
                </div></div>`
              : ''
          }
        `
    }
  `;
}

function renderToast() {
  let host = document.getElementById('toast-container');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-container';
    document.body.appendChild(host);
  }
  host.className = `toast-container${hasStickyBar() ? ' above-bar' : ''}`;
  if (!state.toast) {
    host.innerHTML = '';
    return;
  }
  host.innerHTML = `
    <div class="toast" role="status" aria-live="polite">
      <span>${esc(state.toast.message)}</span>
      ${
        state.toast.actionLabel
          ? `<button type="button" class="toast-action" id="toast-action-btn">${esc(state.toast.actionLabel)}</button>`
          : ''
      }
    </div>
  `;
  const btn = document.getElementById('toast-action-btn');
  if (btn && state.toast.onAction) {
    btn.addEventListener('click', () => {
      const fn = state.toast.onAction;
      state.toast = null;
      if (state.toastTimer) clearTimeout(state.toastTimer);
      renderToast();
      fn();
    });
  }
}

function render(animate = false) {
  const root = document.getElementById('app');
  if (!root) return;

  updatePageMeta(state.route);

  const activeToolId = getActiveToolId(state.route);
  const isTool = Boolean(activeToolId);
  const themeAttr = isTool ? ` data-theme="${activeToolId}"` : '';
  const stickyClass = hasStickyBar() ? ' has-sticky-bar' : '';

  let content = '';
  if (activeToolId === 'merge') content = renderMergeView();
  else if (activeToolId === 'split') content = renderSplitView();
  else if (activeToolId === 'images') content = renderImagesView();
  else if (activeToolId === 'organize') content = renderOrganizeView();
  else if (activeToolId === 'pdf-to-images') content = renderPdfToImagesView();
  else if (activeToolId === 'sign') content = renderSignView();
  else if (activeToolId === 'page-numbers') content = renderPageNumbersView();
  else if (activeToolId === 'watermark') content = renderWatermarkView();
  else if (state.route === 'privacy') content = renderPrivacyPage();
  else if (state.route === 'terms') content = renderTermsPage();
  else if (state.route === 'contact') content = renderContactPage(state.emailCopied);
  else content = renderHomeView();

  // Balanced AdSense spacing + SEO content + internal tool links below every tool workspace
  const adSpacer = isTool ? renderAdSlotZone() : '';
  const seoSection = isTool ? renderToolSeoSection(state.route) : '';

  root.innerHTML = `
    ${renderHeader()}
    <main class="main-content${stickyClass}"${themeAttr}>
      <div class="container${animate ? ' view-enter' : ''}">
        ${content}
        ${adSpacer}
        ${seoSection}
      </div>
    </main>
    ${renderFooter()}
  `;

  bindDynamicInputs();
  if (activeToolId === 'sign' && state.sign.bytes && !state.sign.result && state.sign.mode === 'draw') {
    setupSignatureCanvas();
  }
  renderToast();
}

/* ==================== SIGNATURE CANVAS HELPERS ==================== */
function renderStrokesToCanvas(canvas, strokes, color) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!strokes.length) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2.6, canvas.width * 0.0065);

  for (const stroke of strokes) {
    if (!stroke.length) continue;
    ctx.beginPath();
    ctx.moveTo(stroke[0].x * canvas.width, stroke[0].y * canvas.height);
    if (stroke.length === 1) {
      ctx.lineTo(stroke[0].x * canvas.width + 0.5, stroke[0].y * canvas.height + 0.5);
    } else {
      for (let i = 1; i < stroke.length; i++) {
        const prev = stroke[i - 1];
        const curr = stroke[i];
        const mx = ((prev.x + curr.x) / 2) * canvas.width;
        const my = ((prev.y + curr.y) / 2) * canvas.height;
        ctx.quadraticCurveTo(prev.x * canvas.width, prev.y * canvas.height, mx, my);
      }
      const last = stroke[stroke.length - 1];
      ctx.lineTo(last.x * canvas.width, last.y * canvas.height);
    }
    ctx.stroke();
  }
}

function generateSignatureDataUrl() {
  const sg = state.sign;
  if (sg.mode === 'draw') {
    if (!sg.strokes.length) return '';
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 240;
    renderStrokesToCanvas(c, sg.strokes, sg.inkColor);
    return trimCanvasWhitespace(c);
  } else {
    const text = sg.typedText.trim();
    if (!text) return '';
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 220;
    const ctx = c.getContext('2d');
    const spec = SIG_FONT_SPECS[sg.typedStyle] || SIG_FONT_SPECS[1];
    ctx.fillStyle = sg.inkColor;
    ctx.font = spec.css;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2, c.width - 40);
    return trimCanvasWhitespace(c);
  }
}

function trimCanvasWhitespace(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return '';
  const pad = 16;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(width - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(height - sy, maxY - minY + 1 + pad * 2);
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  out.getContext('2d').drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return out.toDataURL('image/png');
}

function refreshSignaturePreview() {
  state.sign.sigPreviewUrl = generateSignatureDataUrl();
  const frame = document.getElementById('sign-preview-frame');
  if (frame) {
    let overlay = document.getElementById('sig-overlay-img');
    if (state.sign.sigPreviewUrl) {
      if (!overlay) {
        overlay = document.createElement('img');
        overlay.id = 'sig-overlay-img';
        overlay.className = 'sig-overlay-img';
        overlay.alt = 'Signature preview';
        frame.appendChild(overlay);
      }
      overlay.src = state.sign.sigPreviewUrl;
      overlay.style.left = `${state.sign.xNorm * 100}%`;
      overlay.style.top = `${state.sign.yNorm * 100}%`;
      overlay.style.width = `${state.sign.sigWidthNorm * 100}%`;
    } else if (overlay) {
      overlay.remove();
    }
  }
  const btn = document.getElementById('sign-submit-btn');
  if (btn) {
    btn.disabled = !state.sign.sigPreviewUrl;
    const span = btn.querySelector('span');
    if (span) span.textContent = state.sign.sigPreviewUrl ? 'Apply Signature & Save' : 'Create Signature First';
  }
}

function setupSignatureCanvas() {
  const canvas = document.getElementById('sig-canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(300, Math.round(rect.width * dpr));
  canvas.height = Math.max(150, Math.round(rect.height * dpr));
  renderStrokesToCanvas(canvas, state.sign.strokes, state.sign.inkColor);

  let drawing = false;
  let currentStroke = null;

  const getPoint = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height))),
    };
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    currentStroke = [getPoint(e)];
    state.sign.strokes.push(currentStroke);
    document.getElementById('sig-pad-wrap')?.classList.add('has-ink');
    renderStrokesToCanvas(canvas, state.sign.strokes, state.sign.inkColor);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing || !currentStroke) return;
    e.preventDefault();
    currentStroke.push(getPoint(e));
    renderStrokesToCanvas(canvas, state.sign.strokes, state.sign.inkColor);
  });

  const endDraw = () => {
    if (!drawing) return;
    drawing = false;
    currentStroke = null;
    refreshSignaturePreview();
    document.querySelectorAll('[data-action="sig-undo"],[data-action="sig-clear"]').forEach((b) => {
      b.disabled = state.sign.strokes.length === 0;
    });
  };

  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);
}

/* ==================== FILE HANDLERS ==================== */
async function handleMergeFiles(fileList) {
  const files = [...fileList].filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
  if (!files.length) {
    state.merge.error = 'Please choose PDF files (.pdf).';
    render();
    return;
  }
  state.merge.error = '';
  state.merge.result = null;
  state.merge.busy = true;
  state.merge.progress = 5;
  state.merge.progressText = `Reading ${files.length} PDF file${files.length === 1 ? '' : 's'}…`;
  render();

  const errors = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    state.merge.progress = Math.round((i / files.length) * 88) + 6;
    state.merge.progressText = `Loading "${file.name}" (${i + 1} of ${files.length})…`;
    updateProgressDOM(state.merge.progress, state.merge.progressText);
    try {
      const info = await inspectPdfFile(file);
      state.merge.items.push({ id: nextId(), ...info });
    } catch (err) {
      errors.push(friendlyPdfError(err, file.name));
    }
  }
  state.merge.busy = false;
  state.merge.error = errors.join(' ');
  render();
}

async function handleSplitFile(fileList) {
  const file = [...fileList][0];
  if (!file) return;
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
    state.split.error = 'Please choose a valid PDF file (.pdf).';
    render();
    return;
  }
  if (state.split.abortCtrl) state.split.abortCtrl.abort();
  const abortCtrl = new AbortController();
  Object.assign(state.split, {
    error: '',
    result: null,
    abortCtrl,
    busy: true,
    progress: 15,
    progressText: `Opening "${file.name}"…`,
  });
  render();

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    Object.assign(state.split, {
      fileName: file.name,
      fileSize: file.size,
      bytes,
      pages: [],
      selected: new Set(),
      rangeInput: '',
      rangeError: '',
      outputName: `${baseNameWithoutPdf(file.name)}-split.pdf`,
      loadingThumbs: true,
      thumbProgress: 0,
      busy: false,
    });

    await loadPdfPagesWithThumbnails(bytes, {
      maxWidth: 260,
      signal: abortCtrl.signal,
      onMeta: ({ pageCount }) => {
        state.split.pageCount = pageCount;
        state.split.pages = Array.from({ length: pageCount }, (_, idx) => ({ pageNumber: idx + 1, thumbnail: '' }));
        render();
      },
      onPage: (info, current, total) => {
        if (abortCtrl.signal.aborted) return;
        state.split.pages[current - 1] = info;
        state.split.thumbProgress = Math.round((current / total) * 100);
        const box = document.querySelector(`[data-split-thumb="${info.pageNumber}"]`);
        if (box) {
          const placeholder = box.querySelector('.page-placeholder');
          const img = document.createElement('img');
          img.src = info.thumbnail;
          img.alt = `Page ${info.pageNumber}`;
          if (placeholder) placeholder.replaceWith(img);
          else if (!box.querySelector('img')) box.prepend(img);
        }
        const pctEl = document.getElementById('split-thumb-pct');
        if (pctEl) pctEl.textContent = `${state.split.thumbProgress}%`;
      },
    });
    if (!abortCtrl.signal.aborted) {
      state.split.loadingThumbs = false;
      document.getElementById('split-thumb-status')?.remove();
    }
  } catch (err) {
    if (!abortCtrl.signal.aborted) {
      state.split.bytes = null;
      state.split.busy = false;
      state.split.loadingThumbs = false;
      state.split.error = friendlyPdfError(err, file.name);
      render();
    }
  }
}

function handleImageFiles(fileList) {
  const valid = [...fileList].filter(
    (f) => f.type === 'image/jpeg' || f.type === 'image/png' || /\.(jpe?g|png)$/i.test(f.name)
  );
  if (!valid.length) {
    state.images.error = 'Please choose JPG or PNG image files.';
    render();
    return;
  }
  state.images.error = '';
  state.images.result = null;
  for (const file of valid) {
    state.images.items.push({
      id: nextId(),
      file,
      name: file.name,
      size: file.size,
      url: URL.createObjectURL(file),
      rotation: 0,
    });
  }
  render();
}

async function handleOrganizeFile(fileList) {
  const file = [...fileList][0];
  if (!file) return;
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
    state.organize.error = 'Please choose a valid PDF file (.pdf).';
    render();
    return;
  }
  if (state.organize.abortCtrl) state.organize.abortCtrl.abort();
  const abortCtrl = new AbortController();
  Object.assign(state.organize, {
    error: '',
    result: null,
    abortCtrl,
    busy: true,
    progress: 15,
    progressText: `Opening "${file.name}"…`,
  });
  render();

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    Object.assign(state.organize, {
      fileName: file.name,
      fileSize: file.size,
      bytes,
      outputName: `${baseNameWithoutPdf(file.name)}-organized.pdf`,
      loadingThumbs: true,
      thumbProgress: 0,
      busy: false,
    });

    await loadPdfPagesWithThumbnails(bytes, {
      maxWidth: 260,
      signal: abortCtrl.signal,
      onMeta: ({ pageCount }) => {
        state.organize.pageCount = pageCount;
        state.organize.pages = Array.from({ length: pageCount }, (_, idx) => ({
          id: nextId(),
          sourceIndex: idx,
          originalPage: idx + 1,
          thumbnail: '',
          baseRotation: 0,
          rotationDelta: 0,
          deleted: false,
        }));
        render();
      },
      onPage: (info, current, total) => {
        if (abortCtrl.signal.aborted) return;
        const target = state.organize.pages.find((p) => p.originalPage === info.pageNumber);
        if (target) {
          target.thumbnail = info.thumbnail;
          target.baseRotation = info.baseRotation;
        }
        state.organize.thumbProgress = Math.round((current / total) * 100);
        const box = document.querySelector(`[data-org-thumb="${info.pageNumber}"]`);
        if (box) {
          const placeholder = box.querySelector('.page-placeholder');
          const img = document.createElement('img');
          img.src = info.thumbnail;
          img.alt = `Page ${info.pageNumber}`;
          if (target?.rotationDelta) img.style.transform = `rotate(${target.rotationDelta}deg)`;
          if (placeholder) placeholder.replaceWith(img);
          else if (!box.querySelector('img')) box.prepend(img);
        }
        const pctEl = document.getElementById('org-thumb-pct');
        if (pctEl) pctEl.textContent = `${state.organize.thumbProgress}%`;
      },
    });
    if (!abortCtrl.signal.aborted) {
      state.organize.loadingThumbs = false;
      document.getElementById('org-thumb-status')?.remove();
    }
  } catch (err) {
    if (!abortCtrl.signal.aborted) {
      state.organize.bytes = null;
      state.organize.busy = false;
      state.organize.loadingThumbs = false;
      state.organize.error = friendlyPdfError(err, file.name);
      render();
    }
  }
}

async function handlePdfToImagesFile(fileList) {
  const file = [...fileList][0];
  if (!file) return;
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
    state.pdfToImages.error = 'Please choose a valid PDF file (.pdf).';
    render();
    return;
  }
  clearP2IUrls();
  Object.assign(state.pdfToImages, { error: '', busy: true, progress: 18, progressText: `Opening "${file.name}"…`, exported: [] });
  render();
  try {
    const info = await inspectPdfFile(file);
    Object.assign(state.pdfToImages, {
      fileName: file.name,
      fileSize: file.size,
      bytes: info.bytes,
      pageCount: info.pageCount,
      busy: false,
    });
  } catch (err) {
    state.pdfToImages.bytes = null;
    state.pdfToImages.busy = false;
    state.pdfToImages.error = friendlyPdfError(err, file.name);
  }
  render();
}

async function handleSignFile(fileList) {
  const file = [...fileList][0];
  if (!file) return;
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
    state.sign.error = 'Please choose a valid PDF file (.pdf).';
    render();
    return;
  }
  Object.assign(state.sign, { error: '', result: null, busy: true, progress: 20, progressText: `Opening "${file.name}"…` });
  render();
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const info = await loadPdfPagesWithThumbnails(bytes, { maxWidth: 420 });
    Object.assign(state.sign, {
      fileName: file.name,
      fileSize: file.size,
      bytes,
      pageCount: info.pageCount,
      pages: info.pages,
      targetPage: 1,
      outputName: `${baseNameWithoutPdf(file.name)}-signed.pdf`,
      busy: false,
    });
  } catch (err) {
    state.sign.bytes = null;
    state.sign.busy = false;
    state.sign.error = friendlyPdfError(err, file.name);
  }
  render();
}

async function handleSimpleSinglePdfFile(toolKey, fileList, suffix) {
  const target = state[toolKey];
  const file = [...fileList][0];
  if (!file) return;
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
    target.error = 'Please choose a valid PDF file (.pdf).';
    render();
    return;
  }
  Object.assign(target, { error: '', result: null, busy: true, progress: 20, progressText: `Opening "${file.name}"…` });
  render();
  try {
    const info = await inspectPdfFile(file);
    let previewUrl = info.thumbnail;
    try {
      previewUrl = await renderFirstPagePreview(info.bytes, 380);
    } catch {
      // fallback to thumbnail
    }
    Object.assign(target, {
      fileName: file.name,
      fileSize: file.size,
      bytes: info.bytes,
      pageCount: info.pageCount,
      previewUrl,
      outputName: `${baseNameWithoutPdf(file.name)}-${suffix}.pdf`,
      busy: false,
    });
  } catch (err) {
    target.bytes = null;
    target.busy = false;
    target.error = friendlyPdfError(err, file.name);
  }
  render();
}

/* ==================== PROCESSING ACTIONS ==================== */
function updateProgressDOM(pct, text) {
  const fill = document.querySelector('.progress-fill');
  const pctEl = document.querySelector('.progress-pct');
  const labelSpan = document.querySelector('.progress-label > span:last-child');
  if (fill) fill.style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
  if (pctEl) pctEl.textContent = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
  if (labelSpan && text) labelSpan.textContent = text;
}

async function finalizePdfResult(toolKey, bytes, pageCount, outputName, fallbackName, started) {
  const filename = sanitizeFilename(outputName, fallbackName);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  let previewUrl = '';
  try {
    previewUrl = await renderFirstPagePreview(bytes, 240);
  } catch {
    previewUrl = '';
  }
  state[toolKey].result = {
    blob,
    filename,
    pageCount,
    size: blob.size,
    previewUrl,
    elapsedMs: performance.now() - started,
  };
}

async function runMerge() {
  const m = state.merge;
  if (m.items.length < 2 || m.busy) return;
  m.busy = true; m.error = ''; m.progress = 4; m.progressText = 'Preparing PDFs…'; render();
  const started = performance.now();
  try {
    const { bytes, pageCount } = await mergePdfs(m.items, updateProgressDOM);
    await finalizePdfResult('merge', bytes, pageCount, m.outputName, 'PDFly-merged.pdf', started);
  } catch (err) {
    m.error = friendlyPdfError(err, 'one of your PDFs');
  } finally {
    m.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function runSplit() {
  const s = state.split;
  if (!s.bytes || s.busy) return;
  const pageNumbers = s.rangeInput.trim() ? parsePageRanges(s.rangeInput, s.pageCount).pages : [...s.selected].sort((a, b) => a - b);
  if (!pageNumbers.length) {
    s.error = 'Select at least one page or enter a valid page range (like 1-3, 5).';
    render();
    return;
  }
  s.busy = true; s.error = ''; s.progress = 10; s.progressText = 'Starting extraction…'; render();
  const started = performance.now();
  try {
    const { bytes, pageCount } = await extractPdfPages(s.bytes, pageNumbers, updateProgressDOM);
    await finalizePdfResult('split', bytes, pageCount, s.outputName, `${baseNameWithoutPdf(s.fileName)}-split.pdf`, started);
  } catch (err) {
    s.error = friendlyPdfError(err, s.fileName);
  } finally {
    s.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function runImages() {
  const im = state.images;
  if (!im.items.length || im.busy) return;
  im.busy = true; im.error = ''; im.progress = 5; im.progressText = 'Preparing photos…'; render();
  const started = performance.now();
  try {
    const { bytes, pageCount } = await convertImagesToPdf(
      im.items,
      { orientation: im.orientation, pageSize: im.pageSize, margin: im.margin },
      updateProgressDOM
    );
    await finalizePdfResult('images', bytes, pageCount, im.outputName, 'PDFly-images.pdf', started);
  } catch (err) {
    im.error = err?.message || 'Could not convert images to PDF.';
  } finally {
    im.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function runOrganize() {
  const o = state.organize;
  const plan = o.pages.filter((p) => !p.deleted).map((p) => ({ sourceIndex: p.sourceIndex, rotationDelta: p.rotationDelta }));
  if (!plan.length || o.busy) return;
  o.busy = true; o.error = ''; o.progress = 10; o.progressText = 'Applying page changes…'; render();
  const started = performance.now();
  try {
    const { bytes, pageCount } = await organizePdf(o.bytes, plan, updateProgressDOM);
    await finalizePdfResult('organize', bytes, pageCount, o.outputName, `${baseNameWithoutPdf(o.fileName)}-organized.pdf`, started);
  } catch (err) {
    o.error = friendlyPdfError(err, o.fileName);
  } finally {
    o.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function runPdfToImages() {
  const p = state.pdfToImages;
  if (!p.bytes || p.busy) return;
  clearP2IUrls();
  p.busy = true; p.error = ''; p.progress = 4; p.progressText = 'Preparing renderer…'; render();
  try {
    const images = await renderPdfToImages(
      p.bytes,
      { format: p.format, scale: p.scale, baseName: p.fileName },
      updateProgressDOM
    );
    p.exported = images;
  } catch (err) {
    p.error = friendlyPdfError(err, p.fileName);
  } finally {
    p.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function runSign() {
  const sg = state.sign;
  if (!sg.bytes || !sg.sigPreviewUrl || sg.busy) return;
  sg.busy = true; sg.error = ''; sg.progress = 15; sg.progressText = 'Embedding signature…'; render();
  const started = performance.now();
  try {
    const res = await fetch(sg.sigPreviewUrl);
    const sigBytes = new Uint8Array(await res.arrayBuffer());
    const { bytes, pageCount } = await signPdf(
      sg.bytes,
      {
        signatureBytes: sigBytes,
        pageNumber: sg.targetPage,
        xNorm: sg.xNorm,
        yNorm: sg.yNorm,
        widthNorm: sg.sigWidthNorm,
      },
      updateProgressDOM
    );
    await finalizePdfResult('sign', bytes, pageCount, sg.outputName, `${baseNameWithoutPdf(sg.fileName)}-signed.pdf`, started);
  } catch (err) {
    sg.error = friendlyPdfError(err, sg.fileName);
  } finally {
    sg.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function runPageNumbers() {
  const pn = state.pageNumbers;
  if (!pn.bytes || pn.busy) return;
  pn.busy = true; pn.error = ''; pn.progress = 15; pn.progressText = 'Adding page numbers…'; render();
  const started = performance.now();
  try {
    const { bytes, pageCount } = await addPageNumbers(
      pn.bytes,
      {
        position: pn.position,
        format: pn.format,
        fontSize: pn.fontSize,
        startNumber: pn.startNumber,
        skipFirst: pn.skipFirst,
        color: pn.color,
        margin: pn.margin,
      },
      updateProgressDOM
    );
    await finalizePdfResult('pageNumbers', bytes, pageCount, pn.outputName, `${baseNameWithoutPdf(pn.fileName)}-numbered.pdf`, started);
  } catch (err) {
    pn.error = friendlyPdfError(err, pn.fileName);
  } finally {
    pn.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

async function runWatermark() {
  const wm = state.watermark;
  if (!wm.bytes || !wm.text.trim() || wm.busy) return;
  wm.busy = true; wm.error = ''; wm.progress = 15; wm.progressText = 'Applying watermark…'; render();
  const started = performance.now();
  try {
    const { bytes, pageCount } = await addWatermark(
      wm.bytes,
      {
        text: wm.text,
        opacity: wm.opacity / 100,
        fontSize: wm.fontSize,
        color: wm.color,
        style: wm.style,
      },
      updateProgressDOM
    );
    await finalizePdfResult('watermark', bytes, pageCount, wm.outputName, `${baseNameWithoutPdf(wm.fileName)}-watermarked.pdf`, started);
  } catch (err) {
    wm.error = friendlyPdfError(err, wm.fileName);
  } finally {
    wm.busy = false; render(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function clearP2IUrls() {
  for (const img of state.pdfToImages.exported) {
    if (img.url) URL.revokeObjectURL(img.url);
  }
}

function resetTool(toolId) {
  if (toolId === 'merge') {
    state.merge = { items: [], outputName: 'PDFly-merged.pdf', busy: false, progress: 0, progressText: '', error: '', result: null };
  } else if (toolId === 'split') {
    state.split.abortCtrl?.abort();
    state.split = { fileName: '', fileSize: 0, bytes: null, pageCount: 0, pages: [], loadingThumbs: false, thumbProgress: 0, selected: new Set(), rangeInput: '', rangeError: '', outputName: '', busy: false, progress: 0, progressText: '', error: '', result: null, abortCtrl: null };
  } else if (toolId === 'images') {
    for (const item of state.images.items) if (item.url) URL.revokeObjectURL(item.url);
    state.images = { items: [], orientation: state.images.orientation, pageSize: state.images.pageSize, margin: state.images.margin, outputName: 'PDFly-images.pdf', busy: false, progress: 0, progressText: '', error: '', result: null };
  } else if (toolId === 'organize') {
    state.organize.abortCtrl?.abort();
    state.organize = { fileName: '', fileSize: 0, bytes: null, pageCount: 0, pages: [], loadingThumbs: false, thumbProgress: 0, outputName: '', busy: false, progress: 0, progressText: '', error: '', result: null, abortCtrl: null };
  } else if (toolId === 'pdf-to-images') {
    clearP2IUrls();
    state.pdfToImages = { fileName: '', fileSize: 0, bytes: null, pageCount: 0, format: state.pdfToImages.format, scale: state.pdfToImages.scale, busy: false, progress: 0, progressText: '', error: '', exported: [], zipping: false, abortCtrl: null };
  } else if (toolId === 'sign') {
    state.sign = { fileName: '', fileSize: 0, bytes: null, pageCount: 0, pages: [], targetPage: 1, mode: state.sign.mode, inkColor: state.sign.inkColor, strokes: [], typedText: state.sign.typedText, typedStyle: state.sign.typedStyle, sigPreviewUrl: state.sign.mode === 'type' ? state.sign.sigPreviewUrl : '', sigWidthNorm: 0.3, xNorm: 0.72, yNorm: 0.84, outputName: '', busy: false, progress: 0, progressText: '', error: '', result: null, loadingThumbs: false };
  } else if (toolId === 'page-numbers') {
    state.pageNumbers = { fileName: '', fileSize: 0, bytes: null, pageCount: 0, previewUrl: '', position: state.pageNumbers.position, format: state.pageNumbers.format, fontSize: state.pageNumbers.fontSize, startNumber: 1, skipFirst: state.pageNumbers.skipFirst, color: state.pageNumbers.color, margin: 28, outputName: '', busy: false, progress: 0, progressText: '', error: '', result: null };
  } else if (toolId === 'watermark') {
    state.watermark = { fileName: '', fileSize: 0, bytes: null, pageCount: 0, previewUrl: '', text: state.watermark.text || 'CONFIDENTIAL', opacity: state.watermark.opacity, fontSize: state.watermark.fontSize, color: state.watermark.color, style: state.watermark.style, outputName: '', busy: false, progress: 0, progressText: '', error: '', result: null };
  }
  render(true);
}

function getListByKind(kind) {
  if (kind === 'merge') return state.merge.items;
  if (kind === 'images') return state.images.items;
  if (kind === 'organize') return state.organize.pages;
  return null;
}

function reorderArray(arr, fromIdx, toIdx) {
  if (!arr || fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length) return;
  const [moved] = arr.splice(fromIdx, 1);
  arr.splice(toIdx, 0, moved);
}

/* ==================== INPUT & EVENT BINDINGS ==================== */
function bindDynamicInputs() {
  const bindFile = (id, handler) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', (e) => {
      if (e.target.files?.length) handler(e.target.files);
      e.target.value = '';
    });
  };

  bindFile('merge-file-input', handleMergeFiles);
  bindFile('split-file-input', handleSplitFile);
  bindFile('images-file-input', handleImageFiles);
  bindFile('organize-file-input', handleOrganizeFile);
  bindFile('p2i-file-input', handlePdfToImagesFile);
  bindFile('sign-file-input', handleSignFile);
  bindFile('pn-file-input', (files) => handleSimpleSinglePdfFile('pageNumbers', files, 'numbered'));
  bindFile('wm-file-input', (files) => handleSimpleSinglePdfFile('watermark', files, 'watermarked'));

  const bindText = (id, setter) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', (e) => setter(e.target.value));
  };
  bindText('merge-output-name', (v) => (state.merge.outputName = v));
  bindText('split-output-name', (v) => (state.split.outputName = v));
  bindText('images-output-name', (v) => (state.images.outputName = v));
  bindText('org-output-name', (v) => (state.organize.outputName = v));
  bindText('sign-output-name', (v) => (state.sign.outputName = v));
  bindText('pn-output-name', (v) => (state.pageNumbers.outputName = v));
  bindText('wm-output-name', (v) => (state.watermark.outputName = v));

  // Split range live validation
  const splitRange = document.getElementById('split-range-input');
  if (splitRange) {
    splitRange.addEventListener('input', (e) => {
      const val = e.target.value;
      state.split.rangeInput = val;
      const parsed = parsePageRanges(val, state.split.pageCount);
      state.split.rangeError = parsed.error || '';
      state.split.selected = new Set(parsed.pages);
      e.target.classList.toggle('is-invalid', Boolean(state.split.rangeError));
      document.querySelectorAll('[data-action="toggle-split-page"]').forEach((card) => {
        const pg = Number(card.dataset.page);
        const on = state.split.selected.has(pg);
        card.classList.toggle('is-selected', on);
        card.setAttribute('aria-pressed', on ? 'true' : 'false');
        const label = card.querySelector('.page-card-footer > span:last-child');
        if (label) {
          label.textContent = on ? 'Selected' : 'Tap';
          label.style.color = on ? 'var(--split)' : 'var(--ink-muted)';
        }
      });
      const hint = splitRange.parentElement?.querySelector('.field-hint');
      if (hint) {
        if (state.split.rangeError) {
          hint.style.color = 'var(--danger-ink)'; hint.style.fontWeight = '700'; hint.textContent = state.split.rangeError;
        } else {
          hint.style.color = ''; hint.style.fontWeight = ''; hint.innerHTML = 'Type ranges like <strong>1-3, 5</strong> or tap page thumbnails below.';
        }
      }
      const submitBtn = document.getElementById('split-submit-btn');
      const count = state.split.selected.size;
      if (submitBtn) {
        submitBtn.disabled = count === 0 || Boolean(state.split.rangeError);
        const span = submitBtn.querySelector('span');
        if (span) span.textContent = count === 0 ? 'Select pages to extract' : `Extract ${count} Page${count === 1 ? '' : 's'}`;
      }
    });
  }

  // Sign PDF controls
  const sigTypeInput = document.getElementById('sig-type-input');
  if (sigTypeInput) {
    sigTypeInput.addEventListener('input', (e) => {
      state.sign.typedText = e.target.value;
      document.querySelectorAll('.sig-style-btn').forEach((b) => {
        const spec = SIG_FONT_SPECS[b.dataset.style];
        b.textContent = state.sign.typedText || spec?.label || 'Signature';
      });
      refreshSignaturePreview();
    });
  }

  const signPageSelect = document.getElementById('sign-page-select');
  if (signPageSelect) {
    signPageSelect.addEventListener('change', (e) => {
      state.sign.targetPage = Number(e.target.value) || 1;
      render();
    });
  }

  const sigSizeRange = document.getElementById('sig-size-range');
  if (sigSizeRange) {
    sigSizeRange.addEventListener('input', (e) => {
      const pct = Number(e.target.value) || 30;
      state.sign.sigWidthNorm = pct / 100;
      const valEl = document.getElementById('sig-size-val');
      if (valEl) valEl.textContent = `${pct}%`;
      refreshSignaturePreview();
    });
  }

  const signPreviewFrame = document.getElementById('sign-preview-frame');
  if (signPreviewFrame) {
    signPreviewFrame.addEventListener('click', (e) => {
      const r = signPreviewFrame.getBoundingClientRect();
      state.sign.xNorm = Math.max(0.12, Math.min(0.88, (e.clientX - r.left) / Math.max(1, r.width)));
      state.sign.yNorm = Math.max(0.08, Math.min(0.92, (e.clientY - r.top) / Math.max(1, r.height)));
      refreshSignaturePreview();
    });
  }

  // Page Numbers controls
  const pnSizeRange = document.getElementById('pn-size-range');
  if (pnSizeRange) {
    pnSizeRange.addEventListener('input', (e) => {
      state.pageNumbers.fontSize = Number(e.target.value) || 12;
      const v = document.getElementById('pn-size-val');
      if (v) v.textContent = `${state.pageNumbers.fontSize} pt`;
      const lbl = document.getElementById('pn-live-label');
      if (lbl) lbl.style.cssText = renderPageNumbersPreviewStyle(state.pageNumbers);
    });
  }
  const pnStart = document.getElementById('pn-start-input');
  if (pnStart) {
    pnStart.addEventListener('input', (e) => {
      state.pageNumbers.startNumber = Math.max(1, parseInt(e.target.value, 10) || 1);
      const lbl = document.getElementById('pn-live-label');
      if (lbl) {
        const pn = state.pageNumbers;
        const idx = pn.skipFirst && pn.pageCount > 1 ? 2 : 1;
        lbl.textContent = formatPageNumberLabel(pn.startNumber + idx - 1, pn.startNumber + Math.max(1, pn.pageCount) - 1, pn.format);
      }
    });
  }
  const pnSkip = document.getElementById('pn-skip-first');
  if (pnSkip) {
    pnSkip.addEventListener('change', (e) => {
      state.pageNumbers.skipFirst = Boolean(e.target.checked);
      render();
    });
  }

  // Watermark live controls
  const updateWmLive = () => {
    const frame = document.getElementById('wm-preview-frame');
    if (frame) {
      document.getElementById('wm-live-overlay')?.remove();
      frame.insertAdjacentHTML('beforeend', renderWatermarkOverlay(state.watermark));
    }
    const submitBtn = document.getElementById('wm-submit-btn');
    if (submitBtn) submitBtn.disabled = !state.watermark.text.trim();
  };
  const wmText = document.getElementById('wm-text-input');
  if (wmText) {
    wmText.addEventListener('input', (e) => {
      state.watermark.text = e.target.value;
      updateWmLive();
    });
  }
  const wmOpacity = document.getElementById('wm-opacity-range');
  if (wmOpacity) {
    wmOpacity.addEventListener('input', (e) => {
      state.watermark.opacity = Number(e.target.value) || 28;
      const v = document.getElementById('wm-opacity-val');
      if (v) v.textContent = `${state.watermark.opacity}%`;
      updateWmLive();
    });
  }
  const wmSize = document.getElementById('wm-size-range');
  if (wmSize) {
    wmSize.addEventListener('input', (e) => {
      state.watermark.fontSize = Number(e.target.value) || 56;
      const v = document.getElementById('wm-size-val');
      if (v) v.textContent = `${state.watermark.fontSize} pt`;
      updateWmLive();
    });
  }
}

/* Global Delegated Click Listener */
document.addEventListener('click', async (e) => {
  // SPA path links (/privacy, /terms, /contact)
  const navLink = e.target.closest('[data-nav]');
  if (navLink) {
    e.preventDefault();
    const target = navLink.dataset.nav.replace(/^\/+/, '');
    navigate(target);
    return;
  }

  const triggerEl = e.target.closest('[data-trigger-input]');
  if (triggerEl && !e.target.closest('input')) {
    const input = document.getElementById(triggerEl.dataset.triggerInput);
    if (input) {
      e.preventDefault();
      input.click();
    }
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const action = actionEl.dataset.action;

  if (action === 'go-home') navigate('home');
  else if (action === 'open-tool') navigate(actionEl.dataset.tool);
  else if (action === 'install-pwa') {
    if (state.deferredInstallPrompt) {
      const promptEvent = state.deferredInstallPrompt;
      promptEvent.prompt();
      await promptEvent.userChoice.catch(() => {});
      state.deferredInstallPrompt = null;
      render();
    }
  } else if (action === 'dismiss-install') {
    state.installDismissed = true;
    render();
  } else if (action === 'reset-tool') resetTool(actionEl.dataset.tool);
  else if (action === 'move-item') {
    reorderArray(getListByKind(actionEl.dataset.kind), Number(actionEl.dataset.index), Number(actionEl.dataset.index) + Number(actionEl.dataset.dir));
    render();
  } else if (action === 'remove-item') {
    const list = getListByKind(actionEl.dataset.kind);
    const idx = Number(actionEl.dataset.index);
    if (list && list[idx]) {
      const [removed] = list.splice(idx, 1);
      render();
      showToast(`Removed "${removed.name}"`, 'Undo', () => { list.splice(Math.min(idx, list.length), 0, removed); render(); });
    }
  } else if (action === 'rotate-image-item') {
    const item = state.images.items[Number(actionEl.dataset.index)];
    if (item) { item.rotation = (item.rotation + 90) % 360; render(); }
  } else if (action === 'set-img-opt') {
    state.images[actionEl.dataset.key] = actionEl.dataset.val;
    render();
  } else if (action === 'toggle-split-page') {
    const pg = Number(actionEl.dataset.page);
    if (state.split.selected.has(pg)) state.split.selected.delete(pg);
    else state.split.selected.add(pg);
    state.split.rangeError = '';
    state.split.rangeInput = formatPageRanges([...state.split.selected]);
    render();
  } else if (action === 'split-select') {
    const mode = actionEl.dataset.mode;
    const next = new Set();
    if (mode === 'all') for (let i = 1; i <= state.split.pageCount; i++) next.add(i);
    else if (mode === 'odd') for (let i = 1; i <= state.split.pageCount; i += 2) next.add(i);
    else if (mode === 'even') for (let i = 2; i <= state.split.pageCount; i += 2) next.add(i);
    state.split.selected = next;
    state.split.rangeError = '';
    state.split.rangeInput = formatPageRanges([...next]);
    render();
  } else if (action === 'org-rotate') {
    const page = state.organize.pages[Number(actionEl.dataset.index)];
    if (page) { page.rotationDelta = (((page.rotationDelta + Number(actionEl.dataset.delta)) % 360) + 360) % 360; render(); }
  } else if (action === 'org-rotate-all') {
    for (const p of state.organize.pages) if (!p.deleted) p.rotationDelta = (p.rotationDelta + 90) % 360;
    render();
    showToast('Rotated all active pages +90°');
  } else if (action === 'org-toggle-delete') {
    const page = state.organize.pages[Number(actionEl.dataset.index)];
    if (page) {
      page.deleted = !page.deleted;
      render();
      if (page.deleted) showToast(`Page ${page.originalPage} marked for removal`, 'Undo', () => { page.deleted = false; render(); });
    }
  } else if (action === 'org-reset-edits') {
    state.organize.pages.sort((a, b) => a.sourceIndex - b.sourceIndex);
    for (const p of state.organize.pages) { p.rotationDelta = 0; p.deleted = false; }
    render();
    showToast('All page edits reset');
  } else if (action === 'set-p2i-opt') {
    const key = actionEl.dataset.key;
    state.pdfToImages[key] = key === 'scale' ? Number(actionEl.dataset.val) : actionEl.dataset.val;
    render();
  } else if (action === 'p2i-download-one') {
    const img = state.pdfToImages.exported[Number(actionEl.dataset.index)];
    if (img) {
      triggerBlobDownload(img.blob, img.name);
      showToast(`Saved "${img.name}"`);
    }
  } else if (action === 'p2i-download-zip') {
    const list = state.pdfToImages.exported;
    if (!list.length) return;
    if (list.length === 1) {
      triggerBlobDownload(list[0].blob, list[0].name);
      showToast(`Saved "${list[0].name}"`);
      return;
    }
    state.pdfToImages.zipping = true;
    render();
    try {
      const zipBlob = await createZipBlob(list.map((it) => ({ name: it.name, blob: it.blob })));
      const zipName = `${baseNameWithoutPdf(state.pdfToImages.fileName)}-images.zip`;
      triggerBlobDownload(zipBlob, zipName);
      showToast(`Saved "${zipName}" (${list.length} images)`);
    } finally {
      state.pdfToImages.zipping = false;
      render();
    }
  } else if (action === 'sig-mode') {
    state.sign.mode = actionEl.dataset.mode;
    state.sign.sigPreviewUrl = generateSignatureDataUrl();
    render();
  } else if (action === 'sig-color') {
    state.sign.inkColor = actionEl.dataset.color;
    state.sign.sigPreviewUrl = generateSignatureDataUrl();
    render();
  } else if (action === 'sig-style') {
    state.sign.typedStyle = Number(actionEl.dataset.style) || 1;
    state.sign.sigPreviewUrl = generateSignatureDataUrl();
    render();
  } else if (action === 'sig-undo') {
    state.sign.strokes.pop();
    state.sign.sigPreviewUrl = generateSignatureDataUrl();
    render();
  } else if (action === 'sig-clear') {
    state.sign.strokes = [];
    state.sign.sigPreviewUrl = '';
    render();
  } else if (action === 'sig-pos') {
    state.sign.xNorm = Number(actionEl.dataset.x);
    state.sign.yNorm = Number(actionEl.dataset.y);
    render();
  } else if (action === 'set-pn-opt') {
    state.pageNumbers[actionEl.dataset.key] = actionEl.dataset.val;
    render();
  } else if (action === 'set-wm-opt') {
    state.watermark[actionEl.dataset.key] = actionEl.dataset.val;
    render();
  } else if (action === 'wm-preset') {
    state.watermark.text = actionEl.dataset.text;
    render();
  } else if (action === 'run-merge') runMerge();
  else if (action === 'run-split') runSplit();
  else if (action === 'run-images') runImages();
  else if (action === 'run-organize') runOrganize();
  else if (action === 'run-p2i') runPdfToImages();
  else if (action === 'run-sign') runSign();
  else if (action === 'run-pn') runPageNumbers();
  else if (action === 'run-wm') runWatermark();
  else if (action === 'download-result') {
    const keyMap = { 'page-numbers': 'pageNumbers', 'pdf-to-images': 'pdfToImages' };
    const stateKey = keyMap[actionEl.dataset.tool] || actionEl.dataset.tool;
    const res = state[stateKey]?.result;
    if (res?.blob) {
      triggerDownload(res.blob, res.filename);
      showToast(`Saved "${res.filename}"`);
    }
  } else if (action === 'share-result') {
    const keyMap = { 'page-numbers': 'pageNumbers', 'pdf-to-images': 'pdfToImages' };
    const stateKey = keyMap[actionEl.dataset.tool] || actionEl.dataset.tool;
    const res = state[stateKey]?.result;
    if (res?.blob) {
      try {
        await sharePdfBlob(res.blob, res.filename);
      } catch (err) {
        if (err?.name !== 'AbortError') triggerDownload(res.blob, res.filename);
      }
    }
  } else if (action === 'copy-email') {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = SUPPORT_EMAIL;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    state.emailCopied = true;
    render();
    showToast(`Copied ${SUPPORT_EMAIL}`);
    setTimeout(() => {
      if (state.emailCopied) {
        state.emailCopied = false;
        if (state.route === 'contact') render();
      }
    }, 2800);
  }
});

/* Keyboard accessibility for dropzone */
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target?.matches('[data-dropzone]')) {
    e.preventDefault();
    document.getElementById(e.target.dataset.triggerInput)?.click();
  }
});

/* Drag & Drop */
document.addEventListener('dragstart', (e) => {
  const row = e.target.closest('[data-drag-kind]');
  if (!row) return;
  state.dragSource = { kind: row.dataset.dragKind, index: Number(row.dataset.index) };
  row.classList.add('is-dragging');
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(state.dragSource.index));
  }
});

document.addEventListener('dragend', () => {
  state.dragSource = null;
  document.querySelectorAll('.is-dragging,.is-drop-target,.is-dragover').forEach((el) => {
    el.classList.remove('is-dragging', 'is-drop-target', 'is-dragover');
  });
});

document.addEventListener('dragover', (e) => {
  const zone = e.target.closest('[data-dropzone]');
  if (zone) { e.preventDefault(); zone.classList.add('is-dragover'); return; }
  const targetRow = e.target.closest('[data-drag-kind]');
  if (targetRow && state.dragSource && targetRow.dataset.dragKind === state.dragSource.kind) {
    e.preventDefault();
    document.querySelectorAll('.is-drop-target').forEach((el) => el.classList.remove('is-drop-target'));
    targetRow.classList.add('is-drop-target');
  }
});

document.addEventListener('dragleave', (e) => {
  const zone = e.target.closest('[data-dropzone]');
  if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove('is-dragover');
});

document.addEventListener('drop', (e) => {
  const zone = e.target.closest('[data-dropzone]');
  if (zone && e.dataTransfer?.files?.length) {
    e.preventDefault();
    zone.classList.remove('is-dragover');
    const kind = zone.dataset.dropzone;
    if (kind === 'merge') handleMergeFiles(e.dataTransfer.files);
    else if (kind === 'split') handleSplitFile(e.dataTransfer.files);
    else if (kind === 'images') handleImageFiles(e.dataTransfer.files);
    else if (kind === 'organize') handleOrganizeFile(e.dataTransfer.files);
    else if (kind === 'pdf-to-images') handlePdfToImagesFile(e.dataTransfer.files);
    else if (kind === 'sign') handleSignFile(e.dataTransfer.files);
    else if (kind === 'page-numbers') handleSimpleSinglePdfFile('pageNumbers', e.dataTransfer.files, 'numbered');
    else if (kind === 'watermark') handleSimpleSinglePdfFile('watermark', e.dataTransfer.files, 'watermarked');
    return;
  }

  const targetRow = e.target.closest('[data-drag-kind]');
  if (targetRow && state.dragSource && targetRow.dataset.dragKind === state.dragSource.kind) {
    e.preventDefault();
    const fromIdx = state.dragSource.index;
    const toIdx = Number(targetRow.dataset.index);
    const kind = state.dragSource.kind;
    state.dragSource = null;
    if (fromIdx !== toIdx) {
      reorderArray(getListByKind(kind), fromIdx, toIdx);
      render();
    } else {
      targetRow.classList.remove('is-drop-target');
    }
  }
});

/* Browser History Navigation */
const syncRoute = () => {
  const nextRoute = getRouteFromLocation();
  if (nextRoute !== state.route) {
    state.route = nextRoute;
    render(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
};
window.addEventListener('hashchange', syncRoute);
window.addEventListener('popstate', syncRoute);

/* PWA Install Lifecycle */
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredInstallPrompt = e;
  render();
});

window.addEventListener('appinstalled', () => {
  state.deferredInstallPrompt = null;
  showToast('PDFly installed on your Home Screen!');
  render();
});

/* Service Worker Registration */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('Update ready for PDFly', 'Reload', () => {
                worker.postMessage({ type: 'SKIP_WAITING' });
                window.location.reload();
              }, 10000);
            }
          });
        });
      })
      .catch(() => {});
  });
}

/* Initial Render */
state.route = getRouteFromLocation();
render(false);
