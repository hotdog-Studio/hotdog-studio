import {
  createSatteriMarkdownProcessor,
  type SatteriProcessorOptions,
} from '@astrojs/markdown-satteri';
import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { focusablePre } from '../../src/lib/focusable-pre';
import { scrollableTables } from '../../src/lib/scrollable-tables';

type HastPlugin = NonNullable<SatteriProcessorOptions['hastPlugins']>[number];

async function render(markdown: string, earlier: HastPlugin[] = []) {
  const processor = await createSatteriMarkdownProcessor({
    syntaxHighlight: 'prism',
    hastPlugins: [...earlier, focusablePre, scrollableTables],
  });
  const { code } = await processor.render(markdown);
  return parseHTML(`<!doctype html><html><body>${code}</body></html>`).document;
}

// The headings and two rows, in a column with no alignment, then left, centre and right.
const TABLE = [
  '| Plain | Left | Centre | Right |',
  '| ----- | :--- | :----: | ----: |',
  '| one   | two  | three  | four  |',
  '| five  | six  | seven  | eight |',
].join('\n');

// One list per row, and in it one value per cell, so a missing row or cell shows too.
function cells<T>(document: Document, read: (cell: Element) => T): T[][] {
  return Array.from(document.querySelectorAll('tr'), (row) => Array.from(row.children, read));
}

describe('scrollableTables', () => {
  it('puts a table in a box of its own, which scrolls and takes keyboard focus', async () => {
    const document = await render(TABLE);
    const box = document.querySelector('table')?.parentElement;

    expect(box?.tagName).toBe('DIV');
    expect(box?.getAttribute('class')).toBe('table-scroll');
    expect(box?.getAttribute('tabindex')).toBe('0');
    expect(box?.childNodes).toHaveLength(1);
  });

  it('gives each table a box of its own', async () => {
    const document = await render(`${TABLE}\n\nBetween them.\n\n${TABLE}`);
    const boxes = Array.from(document.querySelectorAll('.table-scroll'));

    expect(boxes.map((box) => Array.from(box.children, (child) => child.tagName))).toEqual([
      ['TABLE'],
      ['TABLE'],
    ]);
  });

  it("turns a column's alignment into a class on every cell of it, its heading too", async () => {
    const document = await render(TABLE);
    const row = [null, 'align-left', 'align-center', 'align-right'];

    // linkedom's getAttribute() gives '' for a class that is not there, so ask whether it is.
    expect(
      cells(document, (cell) => (cell.hasAttribute('class') ? cell.getAttribute('class') : null)),
    ).toEqual([row, row, row]);
  });

  it('leaves no style attribute, which the content policy would block', async () => {
    const document = await render(TABLE);

    expect(document.querySelectorAll('[style]')).toHaveLength(0);
  });

  it('keeps the text of the cells', async () => {
    const document = await render(TABLE);

    expect(cells(document, (cell) => cell.textContent)).toEqual([
      ['Plain', 'Left', 'Centre', 'Right'],
      ['one', 'two', 'three', 'four'],
      ['five', 'six', 'seven', 'eight'],
    ]);
  });

  it('leaves alone a style that is not one of the three alignments', async () => {
    // Markdown writes only the alignments, so a plugin that runs first stands in for another source.
    const colourCells: HastPlugin = {
      name: 'colour-cells',
      element: {
        filter: ['td'],
        visit(node, ctx) {
          ctx.setProperty(node, 'style', 'color: red');
        },
      },
    };
    const document = await render('| Head |\n| ---- |\n| cell |', [colourCells]);
    const cell = document.querySelector('td');

    expect(cell?.getAttribute('style')).toBe('color: red');
    expect(cell?.hasAttribute('class')).toBe(false);
  });

  it('adds no box to Markdown with no table, and a code block stays focusable', async () => {
    const document = await render('Some text.\n\n```ts\nconst a = 1;\n```');

    expect(document.querySelectorAll('.table-scroll')).toHaveLength(0);
    expect(document.querySelector('pre')?.getAttribute('tabindex')).toBe('0');
  });
});
