import { defineConfig } from 'vitest/config';

// The checks of the served site (spec §8.8). They need a running candidate, which
// `npm run test:prod` starts, so they are no part of `npm run test:unit`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/container/**/*.test.ts'],
    reporters: ['default', 'junit'],
    outputFile: { junit: 'reports/junit/container.xml' },
  },
});
