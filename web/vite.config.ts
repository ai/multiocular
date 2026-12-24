import { svelte } from '@sveltejs/vite-plugin-svelte'
import { join } from 'node:path'
import { defineConfig } from 'vite'

import { getVersion } from '../server/index.ts'

export default defineConfig(({ command }) => {
  return {
    build: {
      assetsInlineLimit: 0,
      cssMinify: false,
      emptyOutDir: true,
      minify: false,
      outDir: join(import.meta.dirname, '..', 'dist', 'web')
    },
    define: process.env.STORYBOOK
      ? {
          MULTIOCULAR_VERSION: '"0.0.0"',
          SERVER_URL: '"offline"'
        }
      : {
          MULTIOCULAR_VERSION: JSON.stringify(getVersion()),
          SERVER_URL: JSON.stringify(
            command === 'build' ? '' : 'ws://localhost:31337'
          )
        },
    plugins: [svelte()],
    server: {
      proxy: {
        '^/diff\\?': 'http://localhost:31337'
      }
    }
  }
})
