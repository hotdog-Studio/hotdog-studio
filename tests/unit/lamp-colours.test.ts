import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The lights of the site, on the bar at the bottom and on a shelf and its rail, are one light.
const read = (file: string) => readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8');
const TOKENS = [
  ['--lamp-off', '#5c5c5c'],
  ['--lamp-on', '#f2c230'],
  ['--lamp-glow', 'rgb(242 194 48 / 0.65)'],
] as const;

describe("the light's colours", () => {
  it('are tokens', () => {
    for (const [token, colour] of TOKENS) {
      expect(read('styles/tokens.css')).toContain(`${token}: ${colour};`);
    }
  });

  it.each(['components/SlotBar.astro', 'styles/shelves.css'])(
    'come from the tokens in %s, which writes none of them itself',
    (file) => {
      const styles = read(file);
      for (const [token, colour] of TOKENS) {
        expect(styles).toContain(`var(${token})`);
        expect(styles).not.toContain(colour);
      }
    },
  );
});
