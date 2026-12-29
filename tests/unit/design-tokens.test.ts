import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const TOKENS = 'src/styles/tokens.css';

describe('the design tokens', () => {
  it('each have a user', () => {
    const styles = globSync('src/**/*.{astro,css}').map(read).join('\n');
    const named = [...read(TOKENS).matchAll(/^\s*(--[\w-]+):/gm)].map(([, name]) => name);
    expect(named.length).toBeGreaterThan(30);
    expect(named.filter((name) => !new RegExp(`var\\(${name}[,)]`).test(styles))).toEqual([]);
  });
});
