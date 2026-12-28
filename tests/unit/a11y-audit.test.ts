import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { judge, setAsideLine } from '../../cypress/support/a11y-audit';

const { document } = parseHTML(
  `<!doctype html><html><body>
    <h2 id="heading">Things</h2>
    <ul>
      <li data-deck-card><article><p id="front">One</p></article></li>
      <li data-deck-card><article><p id="behind">Two</p></article></li>
    </ul>
  </body></html>`,
);

// A rule as axe reports it, on the elements with these ids.
const rule = (id: string, ...elements: string[]) => ({
  id,
  nodes: elements.map((element) => ({ element: document.getElementById(element) ?? undefined })),
});
const found = (
  violations: ReturnType<typeof rule>[] = [],
  incomplete: ReturnType<typeof rule>[] = [],
) => ({ violations, incomplete });

// Each rule with the ids of its elements.
const said = (rules: readonly ReturnType<typeof rule>[]) =>
  rules.map(({ id, nodes }) => [id, nodes.map(({ element }) => element?.id)]);
const verdict = (...audits: Parameters<typeof judge<ReturnType<typeof rule>>>) => {
  const { violations, undecided, setAside } = judge(...audits);
  return { violations: said(violations), undecided: said(undecided), setAside };
};

describe('judge', () => {
  it('sets aside undecided colour contrast on the cards of a deck, and counts each check', () => {
    const screen = found([], [rule('color-contrast', 'front', 'behind')]);
    expect(verdict(screen, found())).toEqual({ violations: [], undecided: [], setAside: 2 });
  });

  it('sets nothing aside for a page whose plain grid was not audited', () => {
    const screen = found([], [rule('color-contrast', 'front', 'behind')]);
    expect(verdict(screen)).toEqual({
      violations: [],
      undecided: [['color-contrast', ['front', 'behind']]],
      setAside: 0,
    });
  });

  it('keeps undecided contrast outside a card, and counts only what it set aside', () => {
    const screen = found([], [rule('color-contrast', 'heading', 'behind')]);
    expect(verdict(screen, found())).toEqual({
      violations: [],
      undecided: [['color-contrast', ['heading']]],
      setAside: 1,
    });
  });

  it('keeps every other undecided check on a card', () => {
    const screen = found([], [rule('link-in-text-block', 'behind')]);
    expect(verdict(screen, found())).toEqual({
      violations: [],
      undecided: [['link-in-text-block', ['behind']]],
      setAside: 0,
    });
  });

  it('keeps every violation on a card, one of colour contrast too', () => {
    const screen = found([rule('color-contrast', 'behind'), rule('image-alt', 'front')]);
    expect(verdict(screen, found())).toEqual({
      violations: [
        ['color-contrast', ['behind']],
        ['image-alt', ['front']],
      ],
      undecided: [],
      setAside: 0,
    });
  });

  it('keeps all that the plain grid shows: it sets nothing aside there', () => {
    const grid = found([rule('color-contrast', 'front')], [rule('color-contrast', 'behind')]);
    expect(verdict(found(), grid)).toEqual({
      violations: [['color-contrast', ['front']]],
      undecided: [['color-contrast', ['behind']]],
      setAside: 0,
    });
  });

  // The quality summary counts rules, so one broken in both layouts is still one.
  it('gives a rule once, with each element once, whichever layout showed it', () => {
    const screen = found([rule('image-alt', 'front')], [rule('color-contrast', 'heading')]);
    const grid = found([rule('image-alt', 'front', 'behind')], [rule('color-contrast', 'heading')]);
    expect(verdict(screen, grid)).toEqual({
      violations: [['image-alt', ['front', 'behind']]],
      undecided: [['color-contrast', ['heading']]],
      setAside: 0,
    });
  });
});

describe('setAsideLine', () => {
  const entry = { route: '/', scheme: 'dark', state: 'as opened', grid: true, setAside: 22 };

  it('names the page and the scheme, and counts what was not judged', () => {
    expect(setAsideLine(entry)).toBe(
      'a11y: SET ASIDE, not judged: 22 checks of colour contrast on the cards of a deck, on / (dark)',
    );
  });

  it('says so for a page with a deck where there was nothing to set aside', () => {
    expect(setAsideLine({ ...entry, setAside: 0 })).toContain('not judged: 0 checks');
  });

  it.each([
    ['a page with no deck', { grid: false, setAside: 0 }],
    ['a control, which audits a fault put into a page', { state: 'control' }],
  ])('has nothing to say of %s', (_what, change) => {
    expect(setAsideLine({ ...entry, ...change })).toBeUndefined();
  });
});
