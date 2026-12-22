import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Nos testes, o "navegador" fica em Tóquio: se uma tela usar o fuso dele, o teste quebra.
if (process.env.VITEST) process.env.TZ = 'Asia/Tokyo';

export default defineConfig({
  envDir: '..',
  plugins: [react(), tailwindcss()],
  server: { port: 5180, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/teste/preparar.ts',
    env: { VITE_API_URL: 'http://api.teste' },
  },
});
