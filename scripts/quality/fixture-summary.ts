/**
 * Gives the fixture build a pipeline summary for `/quality` to draw. The summary is made up, so
 * only the fixture build takes this integration (astro.config.ts).
 */
import { copyFile, mkdir } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

const SUMMARY = new URL('../../fixtures/quality/summary.json', import.meta.url);

export function fixtureSummary(): AstroIntegration {
  return {
    name: 'fixture-quality-summary',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const folder = new URL('quality/', dir);
        await mkdir(folder, { recursive: true });
        await copyFile(SUMMARY, new URL('summary.json', folder));
      },
    },
  };
}
