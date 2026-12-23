import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: { target: 'es2020', cssMinify: true, chunkSizeWarningLimit: 700 /* the 3D chunk is lazy-loaded after the page is ready */ },
});
