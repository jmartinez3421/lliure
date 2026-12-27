/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { flokiPhotos } from './vite/floki-photos.ts'
import { serviceWorker } from './vite/service-worker.ts'

function pathResolve(dir: string) {
  return resolve(import.meta.dirname, '.', dir)
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), flokiPhotos(), serviceWorker()],
  assetsInclude: ['**/*.mesh'],
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  resolve: {
    alias: [
      {
        find: /@\//,
        replacement: pathResolve('src') + '/',
      },
      {
        find: /^\$\//,
        replacement: pathResolve('public') + '/',
      },
    ],
  },
  test: {
    environment: 'happy-dom',
    setupFiles: ['./src/tests/setup.ts'],
    include: ['{src,scripts}/**/*.{test,spec}.{ts,tsx}'],
    // Sin procesar CSS, salvo el tema: `theme-parity.test.ts` lee su texto.
    css: { include: [/lliure-theme\.css\?raw/] },
    coverage: {
      provider: 'v8',
      reporter: ['text-summary'],
      include: ['src/domain/**', 'src/application/**'],
    },
  },
  build: {
    // El único trozo mayor es el 3D, que va bajo demanda: `scripts/check-build.ts`.
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules\/(react|react-dom|react-router|scheduler)\//,
            },
            {
              name: 'vendor-heroui',
              test: /node_modules\/(@heroui|react-aria|@react-aria|@react-stately|@react-types|@internationalized|@radix-ui|tailwind-variants|tailwind-merge|clsx)\//,
            },
            {
              name: 'vendor-i18n',
              test: /node_modules\/(i18next|react-i18next|i18next-browser-languagedetector)\//,
            },
            {
              name: 'vendor-dexie',
              test: /node_modules\/dexie\//,
            },
            {
              name: 'vendor-motion',
              test: /node_modules\/(framer-motion|motion-dom|motion-utils)\//,
            },
          ],
        },
      },
    },
  },
})
