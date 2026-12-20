import { defineConfig } from 'vite'

export default defineConfig({
 base: './',
 optimizeDeps: {
  // Keep KTX2Loader's relative import.meta.url resolution intact for basis_transcoder.{js,wasm} in dev mode.
  exclude: ['three/addons/loaders/KTX2Loader.js']
 },
 build: {
  chunkSizeWarningLimit: 800,
  rolldownOptions: {
   output: {
    codeSplitting: {
     groups: [
      {
       name: 'three',
       test: /node_modules\/three\/build\//
      }
     ]
    }
   }
  }
 },
 server: {
  host: '127.0.0.1',
  port: 8080,
  strictPort: true
 },
 preview: {
  host: '127.0.0.1',
  port: 8080,
  strictPort: true
 }
})
