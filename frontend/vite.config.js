// Configuración de Vite: registra plugins de Vue y de PWA y define el alias @ para importar desde src/
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    // PWA: genera el manifest y un service worker que cachea la app para que cargue rápido e instalable
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'StimulApp',
        short_name: 'StimulApp',
        description: 'Estimulación cognitiva para personas mayores',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#7b1f2e',
        background_color: '#f5f0e8',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precachea la app y las imágenes de los juegos; la API va a otro origen y nunca se cachea
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
        // Dibujos de la primera versión del Intruso: ya no salen en el juego
        globIgnores: ['intrusos/*.png'],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
