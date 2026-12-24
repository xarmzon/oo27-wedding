import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts', 'vite/**/*.test.ts'],
    // The service tests start a real local database, which is slow on a busy machine.
    testTimeout: 20_000,
    hookTimeout: 30_000,
    // More at once take just as long, and the slowest tests run out of time.
    maxWorkers: 4,
  },
});
