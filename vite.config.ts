import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base を相対パスにすることで、GitHub Pages のサブディレクトリ
// (https://<user>.github.io/<repo>/) でもリポジトリ名に依存せず動作します。
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'NetAtlas ネットワークインフラ図鑑',
        short_name: 'NetAtlas',
        description: '図解とシミュレーションで学ぶネットワークインフラのデジタル図鑑',
        lang: 'ja',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#f3f6fa',
        theme_color: '#0f2540',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'] },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
});
