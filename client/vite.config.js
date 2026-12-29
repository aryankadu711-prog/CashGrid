import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Sends any request that starts with /api on to the Express server.
    // If you change PORT in server/.env, change it here too.
    proxy: { '/api': 'http://localhost:4000' },
  },
  test: { environment: 'jsdom' },
});
