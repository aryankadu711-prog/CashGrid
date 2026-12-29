import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Test-only values. The database tests start their own temporary MongoDB.
    env: {
      MONGODB_URI: 'mongodb://127.0.0.1:1/unused',
      JWT_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
    },
    hookTimeout: 120_000, // the first run downloads MongoDB
  },
});
