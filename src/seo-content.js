import { icons } from './icons.js';

export const SITE_ORIGIN = 'https://pdflyfile.com';

export const HOME_META = {
  path: '/',
  title: 'PDFly — Fast, Private PDF Tools in Your Pocket',
  description:
    'Merge PDFs, split pages, convert JPG/PNG photos to PDF, organize, rotate, sign, number, and watermark PDFs 100% locally in your browser. Files never leave your device.',
};

export const LEGAL_META = {
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy — PDFly',
    description:
      'Learn how PDFly processes every PDF 100% locally in your browser with zero server uploads, plus Google AdSense cookie and analytics disclosures.',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Service — PDFly',
    description:
      'Read PDFly Terms of Service covering free personal and professional use of our client-side PDF tools provided as-is.',
  },
  contact: {
    path: '/contact',
    title: 'Contact Us — PDFly Support',
    description:
      'Need help or want to report a bug in PDFly? Contact our support team directly at yoursupport.pdfly@gmail.com.',
  },
};

export const SEO_TOOL_PAGES = {
  'merge-pdf': {
    route: 'merge-pdf',
    path: '/merge-pdf',
    toolId: 'merge',
    navLabel: 'Merge PDF',
    shortDesc: 'Combine multiple PDFs in any order',
    title: 'Merge PDF Files Online Free — Combine PDFs in Browser',
    description:
      'Merge multiple PDF files into one document online for free. Drag to reorder pages, preview thumbnails, and combine PDFs 100% privately in your browser.',
    h1: 'Merge PDF Files Online Free — Combine PDFs in Browser',
    intro:
      'Combine contracts, receipts, lecture notes, or scanned packets into a single organized PDF right inside your browser. With PDFly, merging happens entirely on your device so private records stay yours.',
    steps: [
      {
        title: 'Select two or more PDFs',
        text: 'Tap Choose PDF Files or drag documents from your phone or desktop into the workspace.',
      },
      {
        title: 'Reorder with drag or arrows',
        text: 'Check each first-page thumbnail, then drag handles or tap the up and down arrows to set the exact order.',
      },
      {
        title: 'Merge and download instantly',
        text: 'Pick a custom filename, tap Merge PDFs, and save your combined PDF in seconds with one tap.',
      },
    ],
    benefits: [
      '100% local browser processing—your PDFs are never uploaded to any remote server.',
      'No file count caps, watermarks, or forced account sign-ups.',
      'Works offline after your first visit so you can combine files anywhere.',
    ],
    faqs: [
      {
        q: 'Can I merge PDF files on my phone without uploading them?',
        a: 'Yes. PDFly combines documents locally inside your mobile browser memory using pdf-lib, so sensitive files never travel over the internet.',
      },
      {
        q: 'Does merging reduce the quality of text or images?',
        a: 'No. Pages are copied directly from each original PDF without re-rasterizing, keeping text sharp, searchable, and identical in quality.',
      },
      {
        q: 'How do I change the order of PDFs before merging?',
        a: 'Use the drag handle on desktop or the large up and down arrow buttons beside each file on mobile to arrange documents in any sequence.',
      },
    ],
  },
  'split-pdf': {
    route: 'split-pdf',
    path: '/split-pdf',
    toolId: 'split',
    navLabel: 'Split PDF',
    shortDesc: 'Extract pages by tap or range',
    title: 'Split PDF Online Free — Extract Pages from PDF',
    description:
      'Split PDF files online for free and extract only the pages you need. Tap visual thumbnails or enter page ranges like 1-3, 5 right in your browser.',
    h1: 'Split PDF Online Free — Extract Pages from PDF',
    intro:
      'Pull out a single invoice, select specific chapters, or remove extra appendix pages from a large PDF in seconds. PDFly renders clear thumbnails locally so you always pick the exact pages you want.',
    steps: [
      {
        title: 'Open your PDF document',
        text: 'Tap Choose PDF File to load your document locally and generate fast preview thumbnails for every page.',
      },
      {
        title: 'Pick pages or type ranges',
        text: 'Tap individual thumbnails, use quick Odd or Even presets, or type ranges like 1-3, 5 into the input box.',
      },
      {
        title: 'Extract your new PDF',
        text: 'Review the selected page count, name your output file, and download the extracted PDF immediately.',
      },
    ],
    benefits: [
      'Zero server uploads—confidential PDFs stay strictly on your own device.',
      'Bidirectional sync between typed page ranges and tapped thumbnail previews.',
      'Instant extraction with no waiting queues, daily caps, or watermarks.',
    ],
    faqs: [
      {
        q: 'What page range format should I enter?',
        a: 'Use commas and hyphens such as 1-3, 5, 8-10. Invalid or out-of-range numbers are flagged immediately before extraction.',
      },
      {
        q: 'Does splitting a PDF modify my original file?',
        a: 'Never. Your original file remains untouched on your device and PDFly creates a brand-new PDF containing only your chosen pages.',
      },
      {
        q: 'Can I extract just one page from a PDF?',
        a: 'Yes. Tap any single page thumbnail (or type its number) and download it as a standalone PDF file.',
      },
    ],
  },
  'image-to-pdf': {
    route: 'image-to-pdf',
    path: '/image-to-pdf',
    toolId: 'images',
    navLabel: 'Image to PDF',
    shortDesc: 'Turn JPG & PNG photos into PDF',
    title: 'JPG & PNG to PDF Converter Online Free',
    description:
      'Convert JPG and PNG photos into a clean PDF online for free. Reorder images, fix rotation, and pick portrait or landscape orientation privately in your browser.',
    h1: 'JPG & PNG to PDF Converter Online Free',
    intro:
      'Turn receipts, whiteboard snapshots, ID scans, and photo sets into a polished multi-page PDF without leaving your browser. PDFly handles mobile camera rotation automatically so images always appear upright.',
    steps: [
      {
        title: 'Add your JPG or PNG photos',
        text: 'Select one or multiple images from your gallery, camera roll, or computer files.',
      },
      {
        title: 'Choose layout and order',
        text: 'Reorder photos with drag or arrows, rotate any image 90°, and pick Portrait or Landscape, page size, and margins.',
      },
      {
        title: 'Create and download your PDF',
        text: 'Tap Create PDF to generate a crisp, share-ready PDF document right on your device.',
      },
    ],
    benefits: [
      'Private on-device conversion—personal photos never touch a cloud server.',
      'Automatic EXIF orientation fix prevents sideways phone photos.',
      'Supports A4, Letter, and Fit-to-Image sizing with clean margin presets.',
    ],
    faqs: [
      {
        q: 'Can I combine both JPG and PNG images into one PDF?',
        a: 'Yes. Mix JPG, JPEG, and PNG files freely in the same PDF, and transparent PNG backgrounds are preserved cleanly.',
      },
      {
        q: 'Which orientation should I choose for photos?',
        a: 'Pick Portrait for tall documents and receipts, Landscape for wide slides or charts, or Fit to match each image’s exact aspect ratio.',
      },
      {
        q: 'Will my photos be uploaded to convert them?',
        a: 'No. Every image is resized if needed and embedded into the PDF entirely inside your browser memory.',
      },
    ],
  },
  'organize-pdf': {
    route: 'organize-pdf',
    path: '/organize-pdf',
    toolId: 'organize',
    navLabel: 'Organize PDF',
    shortDesc: 'Reorder, rotate & delete pages',
    title: 'Organize & Reorder PDF Pages Online Free',
    description:
      'Organize, reorder, rotate, and delete PDF pages online for free. Preview every page thumbnail and save a clean PDF 100% locally in your browser.',
    h1: 'Organize & Reorder PDF Pages Online Free',
    intro:
      'Fix shuffled scans, remove blank pages, and straighten sideways sheets in one clean visual workspace. Every edit happens locally inside your browser so your documents stay completely confidential.',
    steps: [
      {
        title: 'Upload a PDF to organize',
        text: 'Tap Choose PDF File to view every page side by side as a clear, numbered thumbnail.',
      },
      {
        title: 'Reorder, rotate, or remove pages',
        text: 'Drag cards or tap Prev/Next to rearrange order, rotate pages 90°, or delete unwanted pages with one-tap Undo.',
      },
      {
        title: 'Save your organized PDF',
        text: 'Check the kept-page count, tap Save Updated PDF, and download the neatly arranged document.',
      },
    ],
    benefits: [
      '100% private local editing—nothing is uploaded, logged, or stored externally.',
      'Forgiving workflow with instant page restore and a Reset Edits button.',
      'Combines reordering, deleting, and rotating in a single fast pass.',
    ],
    faqs: [
      {
        q: 'Can I undo deleting a page before saving?',
        a: 'Yes. Removed pages stay dimmed with a Restore Page button so you can bring any page back with a single tap.',
      },
      {
        q: 'Does organizing pages keep text selectable?',
        a: 'Yes. PDFly reorders and updates the actual PDF page objects directly, preserving sharp vector text and links.',
      },
      {
        q: 'Can I organize PDFs offline on my phone?',
        a: 'Yes. Once loaded, PDFly caches its tools locally so you can rearrange and clean up PDFs without Wi-Fi or mobile data.',
      },
    ],
  },
  'rotate-pdf': {
    route: 'rotate-pdf',
    path: '/rotate-pdf',
    toolId: 'organize',
    navLabel: 'Rotate PDF',
    shortDesc: 'Rotate pages 90° & 180°',
    title: 'Rotate PDF Pages Online Free — 90° & 180°',
    description:
      'Rotate PDF pages 90°, 180°, or 270° online for free. Fix upside-down scans or rotate all pages at once 100% privately in your browser.',
    h1: 'Rotate PDF Pages Online Free — 90° & 180°',
    intro:
      'Quickly fix sideways contracts or upside-down scans without installing desktop software. Rotate a single page by 90° or 180°, or turn the entire document upright in one tap—all right on your device.',
    steps: [
      {
        title: 'Choose your PDF file',
        text: 'Select a PDF from your device to render crisp thumbnail previews for every page.',
      },
      {
        title: 'Rotate individual or all pages',
        text: 'Tap the left/right 90° buttons on any page (tap twice for 180°), or use Rotate All +90° for the entire document.',
      },
      {
        title: 'Save the rotated PDF',
        text: 'Verify the rotation badge on each thumbnail, then tap Save Updated PDF to permanently save the new orientation.',
      },
    ],
    benefits: [
      'Permanent PDF rotation saved directly in the file—opens upright in every viewer.',
      'Zero file uploads keep scanned IDs, forms, and legal documents completely private.',
      'Live rotation badges (90°, 180°, 270°) make batch corrections effortless.',
    ],
    faqs: [
      {
        q: 'How do I rotate a PDF page by 180 degrees?',
        a: 'Tap the rotate right (or rotate left) button twice on that page. The preview turns upside-right immediately and displays a 180° badge.',
      },
      {
        q: 'Can I rotate only one page instead of the whole PDF?',
        a: 'Yes. Each page has independent rotate controls, so you can fix a single sideways page without affecting the rest of the document.',
      },
      {
        q: 'Is the rotation permanent after downloading?',
        a: 'Yes. PDFly writes the updated rotation angle directly into each PDF page header so it displays properly everywhere.',
      },
    ],
  },
  'sign-pdf': {
    route: 'sign-pdf',
    path: '/sign-pdf',
    toolId: 'sign',
    navLabel: 'Sign PDF',
    shortDesc: 'Draw or type your signature',
    title: 'Sign PDF Online Free — Add Electronic Signature',
    description:
      'Sign PDF documents online for free. Draw a signature on touch screen or type your name, place it on any page, and download securely from your browser.',
    h1: 'Sign PDF Online Free — Add Electronic Signature',
    intro:
      'Sign rental agreements, permission slips, and approval forms straight from your phone or laptop. Draw with your finger or type your name, tap where it belongs, and save the signed PDF without ever uploading a contract.',
    steps: [
      {
        title: 'Open the PDF you need to sign',
        text: 'Select your document locally to preview every page before placing your signature.',
      },
      {
        title: 'Draw or type your signature',
        text: 'Sketch smoothly on the touch pad with Black, Navy, or Red ink, or switch to Type mode and choose a handwriting style.',
      },
      {
        title: 'Position, resize, and save',
        text: 'Select the page, tap directly on the preview to place your signature, adjust size, and download your signed PDF.',
      },
    ],
    benefits: [
      'Maximum privacy—your contracts and personal signature never leave your browser.',
      'Crisp transparent signature background blends naturally onto white or scanned pages.',
      'Instant touch-friendly signing with Undo, Clear, and quick Left/Center/Right placement.',
    ],
    faqs: [
      {
        q: 'Is my drawn signature saved or uploaded anywhere?',
        a: 'No. Your signature exists only inside local browser memory while you sign the document and disappears when you leave the page.',
      },
      {
        q: 'Can I sign a specific page inside a multi-page PDF?',
        a: 'Yes. Use the page selector dropdown to jump to any page, preview it live, and tap exactly where you want the signature placed.',
      },
      {
        q: 'Are PDFly signatures legally binding?',
        a: 'PDFly adds a clean visual electronic signature image annotation. For most everyday forms it works well, though some legal documents may require a cryptographic digital certificate.',
      },
    ],
  },
  'page-numbers': {
    route: 'page-numbers',
    path: '/page-numbers',
    toolId: 'page-numbers',
    navLabel: 'Page Numbers',
    shortDesc: 'Add clean page numbering',
    title: 'Add Page Numbers to PDF Online Free',
    description:
      'Add clean page numbers to any PDF online for free. Choose position, format (1, Page 1, 1 / N), text size, and skip cover pages privately in your browser.',
    h1: 'Add Page Numbers to PDF Online Free',
    intro:
      'Give reports, eBooks, theses, and legal packets professional numbering in seconds. Preview the exact position and format live on your document before saving—with zero uploads and zero watermarks.',
    steps: [
      {
        title: 'Select your PDF document',
        text: 'Tap Choose PDF File to load your document locally and view a live preview of page 1.',
      },
      {
        title: 'Customize position and format',
        text: 'Choose bottom or top alignment, pick a style like 1 / N or Page 1 of N, adjust size and color, and optionally skip the cover page.',
      },
      {
        title: 'Stamp and download',
        text: 'Tap Add Page Numbers to embed crisp vector text onto every selected page and save your finished PDF.',
      },
    ],
    benefits: [
      '100% client-side processing keeps reports and drafts completely confidential.',
      'Sharp vector Helvetica numbering stays legible at any zoom or print size.',
      'Flexible starting numbers and cover-page skip toggle built right in.',
    ],
    faqs: [
      {
        q: 'Can I skip numbering on the cover page?',
        a: 'Yes. Enable the Skip first page (cover) toggle so page 1 stays clean while numbering continues smoothly across the remaining pages.',
      },
      {
        q: 'Can I start numbering at a number other than 1?',
        a: 'Yes. Enter any custom starting number (useful when combining sections printed separately).',
      },
      {
        q: 'Will page numbers look blurry when printed?',
        a: 'No. PDFly embeds real vector font text directly into each page, so numbers remain razor sharp on screen and in print.',
      },
    ],
  },
  'watermark-pdf': {
    route: 'watermark-pdf',
    path: '/watermark-pdf',
    toolId: 'watermark',
    navLabel: 'Add Watermark',
    shortDesc: 'Stamp text across every page',
    title: 'Add Watermark to PDF Online Free',
    description:
      'Add custom text watermarks like CONFIDENTIAL or DRAFT to any PDF online for free. Adjust opacity, size, color, and layout locally in your browser.',
    h1: 'Add Watermark to PDF Online Free',
    intro:
      'Protect drafts, mark internal documents as CONFIDENTIAL, or stamp client previews before sharing. Adjust opacity, angle, color, and text size with a live preview while keeping every file safely on your device.',
    steps: [
      {
        title: 'Load your PDF file',
        text: 'Tap Choose PDF File to open your document privately inside your browser.',
      },
      {
        title: 'Style your watermark text',
        text: 'Type custom text or tap presets like CONFIDENTIAL or DRAFT, then tune opacity, font size, color, and Diagonal, Flat, or Tiled layout.',
      },
      {
        title: 'Apply and download',
        text: 'Confirm the live preview looks balanced, tap Apply Watermark, and save your watermarked PDF immediately.',
      },
    ],
    benefits: [
      'Confidential files never leave your device—ideal for business and legal drafts.',
      'Live overlay preview lets you dial in readability and opacity before saving.',
      'Tiled grid and diagonal styles automatically adapt to each page’s dimensions.',
    ],
    faqs: [
      {
        q: 'What opacity works best for readable watermarks?',
        a: 'Between 20% and 35% keeps the underlying text easy to read while making the watermark clearly visible across every page.',
      },
      {
        q: 'Can I repeat a watermark across the entire page?',
        a: 'Yes. Switch Layout to Tiled to stamp a repeating angled grid across every page of your PDF.',
      },
      {
        q: 'Does adding a watermark work without internet?',
        a: 'Yes. After loading PDFly once, you can watermark documents offline right from your phone or laptop.',
      },
    ],
  },
  'pdf-to-images': {
    route: 'pdf-to-images',
    path: '/pdf-to-images',
    toolId: 'pdf-to-images',
    navLabel: 'PDF to Images',
    shortDesc: 'Save pages as PNG or JPG',
    title: 'PDF to Images Converter Online Free — PNG & JPG',
    description:
      'Convert PDF pages into crisp PNG or JPG images online for free. Download individual pages or all together as a ZIP 100% locally in your browser.',
    h1: 'PDF to Images Converter Online Free — PNG & JPG',
    intro:
      'Turn PDF flyers, slides, receipts, and forms into shareable PNG or JPG images ready for messaging apps or social media. Render high-resolution images privately on your device and download one page or every page in a single ZIP.',
    steps: [
      {
        title: 'Select your PDF file',
        text: 'Tap Choose PDF File to open your document locally in your browser.',
      },
      {
        title: 'Pick format and sharpness',
        text: 'Choose PNG for crisp text and graphics or JPG for smaller file sizes, then select 1.5×, 2× High, or 3× Ultra resolution.',
      },
      {
        title: 'Download images or ZIP',
        text: 'Save individual page images with one tap, or bundle every page into a single ZIP file instantly.',
      },
    ],
    benefits: [
      '100% local rendering using PDF.js—your documents are never uploaded.',
      'Zero-dependency in-browser ZIP packaging works cleanly on iPhone, Android, and desktop.',
      'High-DPI export up to 3× scale produces crisp, legible images.',
    ],
    faqs: [
      {
        q: 'Should I export PDF pages as PNG or JPG?',
        a: 'Choose PNG for sharp text, diagrams, and crisp edges. Choose JPG when you want smaller file sizes for easy emailing or messaging.',
      },
      {
        q: 'Can I download all converted pages at once?',
        a: 'Yes. Tap Download All (ZIP) to bundle every rendered page into one clean ZIP archive without triggering multiple download popups.',
      },
      {
        q: 'Are PDF pages sent to a server to convert?',
        a: 'No. Every page is rendered directly on an HTML5 canvas inside your browser.',
      },
    ],
  },
};

// Primary ordered list of tool routes shown in "More Free PDF Tools" and home navigation
export const TOOL_ROUTE_LIST = [
  SEO_TOOL_PAGES['merge-pdf'],
  SEO_TOOL_PAGES['split-pdf'],
  SEO_TOOL_PAGES['image-to-pdf'],
  SEO_TOOL_PAGES['organize-pdf'],
  SEO_TOOL_PAGES['rotate-pdf'],
  SEO_TOOL_PAGES['sign-pdf'],
  SEO_TOOL_PAGES['page-numbers'],
  SEO_TOOL_PAGES['watermark-pdf'],
  SEO_TOOL_PAGES['pdf-to-images'],
];

// Home grid cards (shows all 8 distinct core tool cards; Rotate PDF has its own dedicated SEO route /rotate-pdf linked in More Free PDF Tools & sitemap)
export const HOME_TOOL_CARDS = [
  { ...SEO_TOOL_PAGES['merge-pdf'], icon: 'merge' },
  { ...SEO_TOOL_PAGES['split-pdf'], icon: 'split' },
  { ...SEO_TOOL_PAGES['image-to-pdf'], icon: 'images' },
  { ...SEO_TOOL_PAGES['organize-pdf'], icon: 'organize' },
  { ...SEO_TOOL_PAGES['pdf-to-images'], icon: 'pdfToImages' },
  { ...SEO_TOOL_PAGES['sign-pdf'], icon: 'sign' },
  { ...SEO_TOOL_PAGES['page-numbers'], icon: 'pageNumbers' },
  { ...SEO_TOOL_PAGES['watermark-pdf'], icon: 'watermark' },
];

export const TOOL_ICON_BY_ID = {
  merge: 'merge',
  split: 'split',
  images: 'images',
  organize: 'organize',
  'pdf-to-images': 'pdfToImages',
  sign: 'sign',
  'page-numbers': 'pageNumbers',
  watermark: 'watermark',
};

function escHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderToolSeoSection(routeKey) {
  const page = SEO_TOOL_PAGES[routeKey];
  if (!page) return '';

  const otherTools = TOOL_ROUTE_LIST.filter((t) => t.route !== routeKey);

  return `
    <article class="seo-section" aria-labelledby="seo-h1">
      <div class="seo-intro-block">
        <h1 class="seo-h1" id="seo-h1">${escHtml(page.h1)}</h1>
        <p class="seo-lead">${escHtml(page.intro)}</p>
      </div>

      <div class="seo-grid">
        <section class="seo-card" aria-label="How to use ${escHtml(page.navLabel)}">
          <h2 class="seo-h2">How to Use ${escHtml(page.navLabel)}</h2>
          <ol class="seo-steps">
            ${page.steps
              .map(
                (step, i) => `
              <li class="seo-step-item">
                <span class="seo-step-num" aria-hidden="true">${i + 1}</span>
                <div>
                  <div class="seo-step-title">${escHtml(step.title)}</div>
                  <p class="seo-step-text">${escHtml(step.text)}</p>
                </div>
              </li>
            `
              )
              .join('')}
          </ol>
        </section>

        <section class="seo-card" aria-label="Privacy benefits">
          <h2 class="seo-h2">Why Use PDFly?</h2>
          <ul class="seo-benefits">
            ${page.benefits
              .map(
                (b) => `
              <li class="seo-benefit-item">
                <span class="seo-benefit-icon" aria-hidden="true">${icons.shieldCheck()}</span>
                <span>${escHtml(b)}</span>
              </li>
            `
              )
              .join('')}
          </ul>
        </section>
      </div>

      <section class="seo-faq-block" aria-label="${escHtml(page.navLabel)} frequently asked questions">
        <h2 class="seo-h2">${escHtml(page.navLabel)} FAQ</h2>
        <div class="faq-list">
          ${page.faqs
            .map(
              (item, idx) => `
            <details class="faq-item"${idx === 0 ? ' open' : ''}>
              <summary class="faq-question">
                <span>${escHtml(item.q)}</span>
                <span class="faq-chevron" aria-hidden="true">${icons.chevronRight()}</span>
              </summary>
              <div class="faq-answer">
                <p>${escHtml(item.a)}</p>
              </div>
            </details>
          `
            )
            .join('')}
        </div>
      </section>

      <nav class="more-tools-block" aria-label="More Free PDF Tools">
        <h2 class="seo-h2">More Free PDF Tools</h2>
        <div class="more-tools-grid">
          ${otherTools
            .map(
              (t) => `
            <a href="${t.path}" class="more-tool-link" data-nav="${t.path}" data-tool="${t.toolId}">
              <span class="more-tool-dot" aria-hidden="true">${icons[TOOL_ICON_BY_ID[t.toolId] || 'fileText']()}</span>
              <span class="more-tool-text">
                <span class="more-tool-title">${escHtml(t.navLabel)}</span>
                <span class="more-tool-sub">${escHtml(t.shortDesc)}</span>
              </span>
            </a>
          `
            )
            .join('')}
        </div>
      </nav>
    </article>
  `;
}
