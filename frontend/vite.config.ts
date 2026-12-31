import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// The app calls the backend directly at the address entered on its start page / in Settings › Backend (stored in
// the browser), so there is no /api proxy. The backend must allow this app's origin via CORS
// (calendar-manager.cors.allowed-origins, which includes the ports below by default).

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
})
