import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/toeic-550-tutor/',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
});
