import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30000,
  },
  resolve: {
    alias: {
      '@baibhav.kumar/git-story-core': path.resolve(rootDir, 'packages/core/src/index.ts'),
      '@baibhav.kumar/git-story-renderer': path.resolve(rootDir, 'packages/renderer/src/index.ts'),
      '@git-story/github-action': path.resolve(rootDir, 'packages/github-action/src/index.ts'),
    },
  },
});
