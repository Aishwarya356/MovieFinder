import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite config only needs the React plugin
export default defineConfig({
  plugins: [react()],
})
