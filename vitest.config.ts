/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  resolve: {
    alias: [
      {
        // The pages import the stylesheet that the photo pipeline writes. The unit tests run before
        // any build does, in a fresh checkout too, so an empty one always stands in for it here.
        find: /^.*\/generated\/photo-placeholders\.css$/,
        replacement: fileURLToPath(new URL('tests/support/no-placeholders.css', import.meta.url)),
      },
    ],
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    reporters: ['default', 'junit'],
    outputFile: { junit: 'reports/junit/unit.xml' },
  },
});
