import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  // tsconfig.json leaves JSX to Next.js, which is not running here.
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts'],
    // Setting up the test database takes a few seconds, and longer on a busy computer.
    hookTimeout: 30_000,
  },
});
