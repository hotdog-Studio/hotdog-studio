import { defineConfig } from 'vitest/config';

// The checks of the release image (spec §10.1). They need it running, which `npm run test:release`
// sees to, so they are no part of `npm run test:unit`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/release/**/*.test.ts'],
    reporters: ['default', 'junit'],
    outputFile: { junit: 'reports/junit/release.xml' },
  },
});
