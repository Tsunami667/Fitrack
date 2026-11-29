import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// base './' : l'app fonctionne aussi bien sur un domaine perso que sur tsunami667.github.io/Fitrack/.
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png', 'apple-touch-icon.png', 'fonts/*.woff2', 'confidentialite.html', 'conditions.html'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        // Les photos ne sont pas pré-téléchargées (≈2 Mo) : elles sont gardées hors-ligne une fois vues.
        runtimeCaching: [{
          urlPattern: /\/exercises\/.*\.webp$/,
          handler: 'CacheFirst',
          options: { cacheName: 'exercise-photos', expiration: { maxEntries: 300 } },
        }],
      },
      manifest: {
        name: 'Fitrack',
        short_name: 'Fitrack',
        description: 'Suivi de musculation et de cardio : séances, routines, records et progression.',
        lang: 'fr',
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f0f0f',
        theme_color: '#0f0f0f',
        categories: ['health', 'fitness', 'sports'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
  },
})
