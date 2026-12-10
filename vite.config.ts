import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { basePath, previewNoindex } from './src/shared/basePath';

/** "/" in production, "/<repo>/" for previews (G-39, BASE_PATH from the deploy workflow). */
const BASE = basePath(process.env.BASE_PATH);

export default defineConfig({
  plugins: [react(), previewNoindex(BASE)],
  base: BASE,
  build: {
    target: 'es2022',
    sourcemap: true,
    // the legacy example pages keep their URLs (hard rule 1)
    rollupOptions: { input: { index: 'index.html', examples_de: 'examples_de.html', examples_en: 'examples_en.html' } },
  },
  css: {
    preprocessorOptions: { scss: { quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'] } },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/unit/setup.ts'],
  },
});
