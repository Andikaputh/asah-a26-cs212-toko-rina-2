import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Shortcut '@' agar import file lebih bersih, cth: import Header from '@/components/common/HeaderBar'
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    // Local-only default. A LAN bind must be an explicit test command.
    host: '127.0.0.1',
    proxy: { '/api': { target: process.env.V1_API_TARGET || 'http://127.0.0.1:8080', changeOrigin: true } },
  },
});
