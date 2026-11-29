import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  base: '/',
  resolve: {
    alias: {
      '@bones/engine': path.resolve(__dirname, '../../packages/bones-engine/src/index.ts'),
    },
  },
  server: {
    port: 5174,
  },
});
