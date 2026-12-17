import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// npm run dev:phone — https на локальной сети: без https у Safari нет WebCrypto
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'phone' ? [basicSsl()] : [])],
  server: { host: true },
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
}));
