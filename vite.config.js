import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function copyPdfWorkerPlugin() {
  const copy = () => {
    const candidates = [
      path.resolve(__dirname, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'),
      path.resolve(__dirname, 'node_modules/pdfjs-dist/build/pdf.worker.mjs'),
      path.resolve(__dirname, 'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs'),
    ];
    const src = candidates.find((p) => fs.existsSync(p));
    if (!src) {
      console.warn('[pdfly] Could not find pdf.worker in node_modules/pdfjs-dist');
      return;
    }
    const pubDir = path.resolve(__dirname, 'public');
    fs.mkdirSync(pubDir, { recursive: true });
    fs.copyFileSync(src, path.join(pubDir, 'pdf.worker.min.mjs'));
  };

  return {
    name: 'copy-pdf-worker',
    buildStart: copy,
    configureServer: copy,
  };
}

export default defineConfig({
  plugins: [copyPdfWorkerPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          'pdf-lib': ['pdf-lib'],
          'pdfjs': ['pdfjs-dist'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
