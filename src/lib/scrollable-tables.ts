import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';

type ScrollableTablesPlugin = NonNullable<SatteriProcessorOptions['hastPlugins']>[number];

/** The `style` Markdown gives a cell of an aligned column, and the class that takes its place. */
const ALIGNMENT_CLASSES: ReadonlyMap<string, string> = new Map([
  ['text-align: left', 'align-left'],
  ['text-align: center', 'align-center'],
  ['text-align: right', 'align-right'],
]);

/**
 * Puts every table in a box that scrolls sideways, so that a wide one does not make the page
 * scroll, and makes the box keyboard-focusable, as `focusablePre` does a code block. A column's
 * alignment arrives as a `style` attribute on each cell, which the content policy blocks
 * (spec §10.2), so it becomes a class. A table written as HTML inside Markdown is not visited.
 */
export const scrollableTables = {
  name: 'scrollable-tables',
  element: [
    {
      filter: ['table'],
      visit(node, ctx) {
        ctx.wrapNode(node, {
          type: 'element',
          tagName: 'div',
          properties: { className: ['table-scroll'], tabIndex: 0 },
          children: [],
        });
      },
    },
    {
      filter: ['th', 'td'],
      visit(node, ctx) {
        const { style } = node.properties;
        const alignment = typeof style === 'string' ? ALIGNMENT_CLASSES.get(style) : undefined;
        if (alignment === undefined) return;
        ctx.setProperty(node, 'style', undefined);
        ctx.setProperty(node, 'className', [alignment]);
      },
    },
  ],
} satisfies ScrollableTablesPlugin;
