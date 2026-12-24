import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  define: {
    __GITHUB_OWNER__: JSON.stringify(process.env.GITHUB_REPOSITORY_OWNER || process.env.VITE_GITHUB_OWNER || ''),
    __GITHUB_REPOSITORY__: JSON.stringify(process.env.GITHUB_REPOSITORY || process.env.VITE_GITHUB_REPOSITORY || '')
  },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 900,
    // A visitor sees one room of fifty. Small pictures would otherwise all travel inside the first script.
    assetsInlineLimit: file => /[\\/]src[\\/]assets[\\/](site|swatches|fonts)[\\/]/.test(file) ? false : undefined
  }
})
