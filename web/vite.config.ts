import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Google's sign-in script needs this on http://localhost.
  server: { headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' } },
})
