import { alphaTab } from '@coderline/alphatab-vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    alphaTab(),
    VitePWA({
      registerType: 'autoUpdate',
      // The score engraver and its music font must work offline too.
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/upload\.wikimedia\.org\//,
            handler: 'CacheFirst',
            options: { cacheName: 'artist-photos', expiration: { maxEntries: 200 } },
          },
        ],
      },
      manifest: {
        name: 'Gratte',
        short_name: 'Gratte',
        lang: 'fr',
        display: 'standalone',
        theme_color: '#b45309',
        background_color: '#ffffff',
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
