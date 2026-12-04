import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  clean: true,
  // The shared package is TypeScript source, so put it inside the bundle.
  noExternal: ['@mnt/shared'],
});
