import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'path';

// https://vitejs.dev/config/
// Switched to the function form so `npm run build:analyze` (vite build
// --mode analyze) can conditionally add the bundle visualizer below --
// no equivalent `--report` flag exists in Vite itself (it isn't a real
// CLI option), which previously made that suggestion a no-op.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Only active for `npm run build:analyze` -- writes a treemap of
    // real post-minification/gzip/brotli chunk sizes to
    // dist/bundle-report.html instead of running on every normal build.
    ...(mode === 'analyze'
      ? [visualizer({ filename: 'dist/bundle-report.html', gzipSize: true, brotliSize: true, template: 'treemap' })]
      : []),
    // injectManifest (not generateSW): src/sw.ts is a real, hand-written
    // service worker with its own Background Sync handler for the
    // offline-first action queue -- this just injects the real built
    // asset manifest into its self.__WB_MANIFEST placeholder and bundles
    // the npm workbox packages it imports, rather than generating a
    // whole service worker from scratch. injectRegister: null because
    // src/main.tsx already registers '/sw.js' itself.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: null,
      manifest: false,
      injectManifest: {
        // Same large, rarely-used vendor chunks this config's own
        // manualChunks below groups separately and modulePreload.resolveDependencies
        // already excludes from eager preloading -- precached opportunistically
        // instead via src/sw.ts's StaleWhileRevalidate script/style route,
        // so getting basic offline support doesn't force downloading all of
        // recharts/d3, jspdf/html2canvas, the QR libraries, and the Gemini SDK
        // upfront on a device that may never use those features.
        globIgnores: [
          '**/vendor-pdf-*.js',
          '**/vendor-charts-*.js',
          '**/vendor-qr-*.js',
          '**/vendor-ai-*.js',
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@lib': path.resolve(__dirname, './src/lib'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@types': path.resolve(__dirname, './src/types'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    watch: {
      // Vite's dev-server file watcher does NOT respect .gitignore, so
      // without this it picks up Cypress's own internal housekeeping
      // writes under cypress/downloads (created even when a test never
      // triggers a real download) and treats them as source changes,
      // broadcasting an HMR full-page-reload to the connected browser.
      // That reload detaches whatever element Cypress is mid-interaction
      // with ("the page updated... subject no longer attached to DOM"),
      // which is exactly what failed the e2e-cypress CI job.
      ignored: ['**/cypress/downloads/**', '**/cypress/screenshots/**', '**/cypress/videos/**'],
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1200,
    modulePreload: {
      // By default Vite preloads every chunk a dynamic import might need,
      // including large vendor chunks (recharts/d3, jspdf/html2canvas,
      // qrcode) that only a handful of lazy routes/features actually use.
      // That inflated the root route's initial network payload by ~1.1MB
      // of mostly-unused JS and was the main driver of its Lighthouse
      // performance score failing the 0.5 floor. These chunks are still
      // fetched the moment the feature that needs them is actually used
      // (Vite injects the preload for that specific navigation then) --
      // this only stops them being preloaded for every page regardless.
      resolveDependencies: (_filename, deps) =>
        deps.filter((dep) => !/\/vendor-(pdf|charts|qr|ai)-/.test(dep)),
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react';
            }
            if (id.includes('recharts') || id.includes('d3')) {
              return 'vendor-charts';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('motion')) {
              return 'vendor-animation';
            }
            if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('canvg')) {
              return 'vendor-pdf';
            }
            if (id.includes('qrcode') || id.includes('jsqr') || id.includes('zxing')) {
              return 'vendor-qr';
            }
            if (id.includes('@supabase') || id.includes('postgrest') || id.includes('realtime')) {
              return 'vendor-supabase';
            }
            // Server-side-only Gemini SDK -- the only src/ code that
            // imports it (ai-copilot.ts, gemini-config.ts, the agent
            // classes, etc.) is itself only reachable through already-lazy
            // panels (AgentOrchestratorPanel, AIBusinessManager, ...).
            // Without its own bucket this fell into the 'vendor-common'
            // catch-all below, which gets modulepreloaded on every route --
            // forcing the whole Gemini SDK onto "/"'s critical path for a
            // feature "/" never renders.
            if (id.includes('@google/genai')) {
              return 'vendor-ai';
            }
            return 'vendor-common';
          }
        },
      },
    },
  },
}));
