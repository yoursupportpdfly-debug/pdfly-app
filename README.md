# PDFly — Fast, Private PDF Tools in Your Pocket

PDFly is a mobile-first Progressive Web App (PWA) with **8 client-side PDF tools** powered by `pdf-lib` and `PDF.js`. Every file is processed **100% locally in the user's browser**—nothing is ever uploaded to a server.

## Included Tools
1. **Merge PDF** — Combine multiple PDFs with drag-and-drop and up/down arrow reordering.
2. **Split PDF** — View page thumbnails or type ranges (e.g., `1-3, 5`) to extract pages.
3. **Images to PDF** — Convert JPG/PNG photos into a PDF with orientation, size, and margin controls.
4. **Organize & Rotate** — Rotate individual pages ±90°, reorder, or remove unwanted pages.
5. **PDF to Images** — Export pages as high-resolution PNG or JPG individually or as a ZIP.
6. **Sign PDF** — Draw (touch-friendly) or type a signature and tap where to place it.
7. **Page Numbers** — Add formatted page numbers with position, color, and cover-skip controls.
8. **Add Watermark** — Stamp custom text watermarks with opacity, size, color, and layout options.

Also includes `/privacy`, `/terms`, and `/contact` pages, a full PWA `manifest.json`, SVG + PNG icons (standard & maskable), and an offline-first service worker (`public/sw.js`).

## Local Development
```bash
npm install
npm run dev
```

## Cloudflare Pages Deployment
- **Framework preset:** `Vite` (or `None`)
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **SPA Routing:** `public/_redirects` (`/* /index.html 200`) and `public/_headers` are automatically copied into `dist/` during build.
