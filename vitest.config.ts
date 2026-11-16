import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'packages/**/*.test.ts', 'apps/**/*.test.ts'],
    testTimeout: 20000,
  },
  resolve: {
    alias: {
      '@bones/engine': path.resolve(__dirname, 'packages/bones-engine/src/index.ts'),
    },
  },
});
