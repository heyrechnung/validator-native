import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // The validator loads its .wasm file relative to its own module.
    exclude: ['@heyrechnung/validator', '@heyrechnung/validator-react'],
  },
})
