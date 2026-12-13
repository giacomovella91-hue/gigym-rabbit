/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Se il repository su GitHub ha un altro nome, cambia anche qui.
const BASE = '/gigym-rabbit/';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // la registrazione è in src/pwa.ts
      includeManifestIcons: false, // le icone sono già in globPatterns
      manifest: {
        id: BASE,
        name: 'GIGYM RABBIT',
        short_name: 'Gigym Rabbit',
        description: 'Registro degli allenamenti, con un coniglio che segue la tua forma.',
        lang: 'it',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0a0a0b',
        background_color: '#0a0a0b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    env: { TZ: 'Europe/Rome' },
    include: ['src/**/*.test.ts'],
  },
});
