import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The conditions of a file's media queries that ask about scripting, without its comments. */
function scriptingQueries(css: string): string[] {
  const queries = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@media\s+([^{]+)\{/g);
  return [...queries]
    .map(([, condition = '']) => condition.replace(/\s+/g, ' ').trim())
    .filter((condition) => condition.includes('scripting'));
}

/** Each such query of the site's stylesheets and of its components' <style>, with its file. */
const queries = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => /\.(css|astro)$/.test(file))
  .flatMap((file) => {
    const text = readFileSync(`src/${file}`, 'utf8');
    const css = file.endsWith('.css')
      ? text
      : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, style]) => style).join('\n');
    return scriptingQueries(css).map((condition) => ({ file, condition }));
  });

// A browser that does not know `scripting` takes a query about it as false, and the negation of the
// query as false too: a rule under a `not` would be lost there.
describe('the media queries about scripting', () => {
  it('are read from a stylesheet over line breaks, and not from its comments', () => {
    expect(
      scriptingQueries(
        '/* @media not (scripting: none) { */ @media (width > 1px) { }\n@media screen and\n  (scripting: enabled) { }',
      ),
    ).toEqual(['screen and (scripting: enabled)']);
  });

  it('are the decks’ and the rail’s, among others', () => {
    const files = queries.map(({ file }) => file);
    expect(files).toEqual(expect.arrayContaining(['styles/deck.css', 'styles/shelves.css']));
  });

  it('are never negated', () => {
    expect(queries.filter(({ condition }) => /\bnot\b/.test(condition))).toEqual([]);
  });

  // The one rule for a page without scripting does the work of a script. A browser that does not
  // know the feature runs the script, and needs no such rule.
  it('ask for a page without scripting only where a rule stands in for a script', () => {
    expect(
      queries.filter(({ condition }) => /scripting\s*:\s*(none|initial-only)/.test(condition)),
    ).toEqual([{ file: 'components/CartMore.astro', condition: '(scripting: none)' }]);
  });
});
