import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Relatív útvonalak: a dist mappa bármilyen tárhelyen vagy almappában működik.
  base: './',
  plugins: [
    react(),
    VitePWA({
      // Az új verzió a következő indításkor lép életbe, így edzés közben sosem tölt újra.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Személyi edző – saját testsúlyos edzés',
        short_name: 'Edző',
        description: 'Személyre szabott, eszköz nélküli otthoni edzésprogram.',
        lang: 'hu',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f1b22',
        theme_color: '#0f1b22',
        categories: ['fitness', 'health'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallback: 'index.html', navigateFallbackDenylist: [/\.apk$/] },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.{ts,tsx}'] },
});
