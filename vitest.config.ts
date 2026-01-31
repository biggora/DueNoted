import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/e2e/**', '**/e2e-results/**'],
    env: {
      JWT_SECRET: 'test-secret-at-least-32-characters-long-for-hs256',
      JWT_ISSUER: 'test-issuer',
      JWT_AUDIENCE: 'test-audience',
      CRON_SECRET: 'test-cron-secret',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
});
