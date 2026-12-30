import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { privateCustomerData } from './scripts/private-customer-data.mjs';

export default defineConfig({
  plugins: [react(), privateCustomerData()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api/v1': {
        target: process.env.CRM_SYNC_TARGET || 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local-data/**', '**/Customer Master List*.xlsx'],
    },
  },
});
