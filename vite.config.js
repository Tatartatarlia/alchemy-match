import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/alchemy-match/',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
  },
});
