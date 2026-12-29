import { describe, expect, it } from 'vitest';
import ShelfList from '../../../src/components/ShelfList.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

const lights = [
  { id: 'row-spring', name: 'Spring tides' },
  { id: 'row-neap', name: 'Neap tides' },
];
const shelves =
  '<li class="shelf" data-shelf id="row-spring"></li><li class="shelf" data-shelf id="row-neap"></li>';

const render = (props: object = {}) =>
  renderHtml(
    ShelfList,
    { title: 'Tides', count: 2, lights, ...props },
    { line: 'When the water turns.', default: shelves },
  );

describe('ShelfList', () => {
  it('stands the page’s title and line over the first shelf, which they are not part of', async () => {
    const doc = await render();
    const over = doc.querySelector('[data-shelves] > [data-shelf-over]');
    expect([...(over?.children ?? [])].map((part) => [part.tagName, textOf(part)])).toEqual([
      ['H1', 'Tides'],
      ['P', 'When the water turns.'],
    ]);
    expect(over?.querySelector('h1')?.classList.contains('page-title')).toBe(true);
    expect(over?.hasAttribute('data-shelf')).toBe(false);
    expect(over?.querySelectorAll('[data-shelf], .shelf, .shelf-no')).toHaveLength(0);
  });

  it('holds the shelves it is given as the items of one list, after the title', async () => {
    const doc = await render();
    const holder = doc.querySelector('[data-shelves]');
    expect([...(holder?.children ?? [])].map((part) => part.tagName)).toEqual(['DIV', 'UL']);
    const list = holder?.querySelector('ul');
    expect(list?.getAttribute('class')?.split(' ')).toEqual(['cart-shelves', 'bare-list']);
    // Safari drops the list role from a list with no bullets.
    expect(list?.getAttribute('role')).toBe('list');
    expect([...(list?.children ?? [])].map((item) => item.id)).toEqual(['row-spring', 'row-neap']);
  });

  it('has the rail after the shelves, with the lights it is given', async () => {
    const doc = await render();
    const rail = doc.querySelector('nav.shelf-rail');
    expect(rail?.closest('[data-shelves]')).toBeNull();
    expect([...(rail?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href'))).toEqual([
      '#row-spring',
      '#row-neap',
    ]);
  });

  it('with nothing to list has its title and line, and no shelves and no rail', async () => {
    const doc = await render({ count: 0 });
    expect(textOf(doc.querySelector('h1'))).toBe('Tides');
    expect(textOf(doc.querySelector('[data-shelf-over] p'))).toBe('When the water turns.');
    expect(doc.querySelectorAll('ul, [data-shelf], nav.shelf-rail')).toHaveLength(0);
  });

  it('writes no style attribute', async () => {
    const doc = await render();
    expect(doc.querySelectorAll('[style]')).toHaveLength(0);
  });

  it('says that its list is one of cards, and loads the script that sends their cartridges', async () => {
    const doc = await render();
    expect(doc.querySelector('ul.cart-shelves')?.hasAttribute('data-plug-stage')).toBe(true);
    const scripts = [...doc.querySelectorAll('script')].map((script) => script.getAttribute('src'));
    expect(scripts).toContainEqual(expect.stringContaining('/PlugIn.astro'));
  });
});
