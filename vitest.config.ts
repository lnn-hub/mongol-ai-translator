import { defineConfig } from 'vitest/config';

// Runs the tests of every workspace with one command: `npm test`.
export default defineConfig({
  test: {
    projects: ['apps/*', 'packages/*'],
  },
});
