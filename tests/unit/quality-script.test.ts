import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// What the /quality page's script ships to the browser. A library in any of these, Zod above all,
// would spend the page's whole script budget (15 KB compressed, spec §8.7).
const SHIPPED = [
  'src/scripts/quality.ts',
  'src/lib/quality-draw.ts',
  'src/lib/quality-state.ts',
  'src/lib/quality-schema.ts',
];

// Every module a file names: after `from`, and in a bare or a dynamic `import`.
const imported = (file: string): string[] =>
  Array.from(
    readFileSync(file, 'utf8').matchAll(/\b(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g),
    (match) => match[1] ?? '',
  );

describe("the quality page's script", () => {
  it.each(SHIPPED)('%s imports only the other quality modules, by a relative path', (file) => {
    for (const module of imported(file)) {
      expect(module).toMatch(/^\.{1,2}\/(?:lib\/)?quality-(?:draw|state|schema)$/);
    }
  });

  // Without this, the test above would pass on a pattern that found nothing.
  it('joins the drawing and the state modules', () => {
    expect(imported('src/scripts/quality.ts')).toEqual([
      '../lib/quality-draw',
      '../lib/quality-state',
    ]);
  });
});
