import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Em desenvolvimento o front (porta 5173) repassa /api para o servidor (porta 3000).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
