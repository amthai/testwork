import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, normalizePath, type Plugin } from 'vite'

function preloadLandingLid(): Plugin {
  const lidModule = normalizePath(path.resolve(import.meta.dirname, 'src/lib/lid-shell.ts'))
  let base = '/'
  return {
    name: 'preload-landing-lid',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        const lid = Object.values(bundle ?? {}).find(chunk =>
          chunk.type === 'chunk' && chunk.facadeModuleId === lidModule,
        )
        return lid ? [{
          tag: 'link',
          attrs: {
            rel: 'preload',
            as: 'script',
            crossorigin: true,
            href: `${base}${lid.fileName}`,
            media: '(prefers-reduced-motion: no-preference)',
          },
          injectTo: 'head',
        }] : []
      },
    },
  }
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react(), tailwindcss(), preloadLandingLid()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:3001', '/health': 'http://127.0.0.1:3001' },
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
