import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      manifest: {
        name: 'WhereIs Pro',
        short_name: 'WhereIs',
        description: 'AI-powered item finder with heatmaps and AR navigation',
        theme_color: '#1a365d',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '/',
        orientation: 'portrait',
        icons: [
          {
            src: 'icon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Log item',
            short_name: 'Log',
            description: 'Log item via voice',
            url: '/?action=voice-log',
          },
          {
            name: 'Heatmaps',
            short_name: 'Heatmaps',
            description: 'Inspect movement and placement heatmaps',
            url: '/?view=heatmap',
          },
        ],
        categories: ['productivity', 'utilities'],
      },
      workbox: {
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'document',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'whereis-html',
            },
          },
          {
            urlPattern: ({ request }) => ['style', 'script', 'worker'].includes(request.destination),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'whereis-assets',
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        suppressWarnings: true,
        navigateFallback: '/',
      },
    }),
  ],
})
