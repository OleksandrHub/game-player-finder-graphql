import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { JWT_SECRET: 'test-secret-with-at-least-thirty-two-characters' },
    fileParallelism: false,
  },
});
