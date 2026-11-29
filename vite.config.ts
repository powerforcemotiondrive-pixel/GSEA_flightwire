import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    build: {
      rollupOptions: {
        input: path.resolve(__dirname, 'app.html'),
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: 'assets/flightwire.js',
          assetFileNames: (assetInfo) => {
            const name = assetInfo.names?.[0] || assetInfo.name || '';
            if (name.endsWith('.css')) return 'assets/flightwire.css';
            return 'assets/[name][extname]';
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'offline-classic-html',
        apply: 'build',
        enforce: 'post',
        transformIndexHtml: {
          order: 'post',
          handler(html: string) {
            return html
              .replace(
                /<script\s+type="module"\s+(?:crossorigin\s+)?src="([^"]+)"><\/script>/g,
                '<script defer src="$1"></script>'
              )
              .replace(
                /<link\s+rel="stylesheet"\s+crossorigin\s+href="([^"]+)">/g,
                '<link rel="stylesheet" href="$1">'
              );
          },
        },
        writeBundle() {
          const distDir = path.resolve(__dirname, 'dist');
          const appHtml = path.join(distDir, 'app.html');
          const indexHtml = path.join(distDir, 'index.html');
          if (fs.existsSync(appHtml)) {
            fs.renameSync(appHtml, indexHtml);
          }
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'GSEAFLIGHTWire Aviation Intelligence',
          short_name: 'GSEAFLIGHTWire',
          description:
            'Real-time aviation news aggregator with aircraft model filters, incident tracking, Moodle embedding, and offline in-flight caching.',
          theme_color: '#0B0F14',
          background_color: '#0B0F14',
          display: 'standalone',
          start_url: './',
          scope: './',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /data\/news\.json.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'flightwire-api-news',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /src\/assets\/images\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'flightwire-editorial-images',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ before VitePWA scans dist/, then syncs the
      // compiled static bundle to repo root so GitHub Pages (main root) and local
      // file:// opening both work directly.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        enforce: 'post',
        writeBundle(): void {
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
          }
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          if (fs.existsSync(distDir)) {
            // Clean stale generated assets/workbox files in repository root
            const rootAssetsDir = path.resolve(__dirname, 'assets');
            if (fs.existsSync(rootAssetsDir)) {
              fs.rmSync(rootAssetsDir, {recursive: true, force: true});
            }
            for (const entry of fs.readdirSync(__dirname)) {
              if (/^workbox-.*\.js$/.test(entry)) {
                fs.rmSync(path.join(__dirname, entry), {force: true});
              }
            }

            // Copy compiled static site files from dist/ to repo root (never overwrite src/)
            const rootSyncTargets = [
              'index.html',
              'assets',
              'data',
              'manifest.webmanifest',
              'sw.js',
              'apple-touch-icon.png',
              'icon.svg',
              'pwa-192x192.png',
              'pwa-512x512.png',
              'pwa-maskable-512x512.png',
              '.nojekyll',
              ...fs.readdirSync(distDir).filter((entry) => /^workbox-.*\.js$/.test(entry)),
            ];

            for (const item of rootSyncTargets) {
              const fromPath = path.join(distDir, item);
              const toPath = path.join(__dirname, item);
              if (fs.existsSync(fromPath)) {
                fs.cpSync(fromPath, toPath, {recursive: true, force: true});
              }
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
