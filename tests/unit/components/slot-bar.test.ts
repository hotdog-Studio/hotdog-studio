import { describe, expect, it } from 'vitest';
import SlotBar from '../../../src/components/SlotBar.astro';
import { renderHtml } from '../../support/render';

const cartridge = '<div id="own-cartridge">Tide Tracker</div>';
const render = (own: boolean) => renderHtml(SlotBar, { own }, { default: cartridge });

const bars = (doc: Document) => [...doc.querySelectorAll('.slot-bar')];
// An element's children, in order, each by its class.
const inside = (element: Element | null | undefined) =>
  [...(element?.children ?? [])].map((child) => child.getAttribute('class'));

describe('SlotBar', () => {
  it.each([false, true])(
    'with a cartridge of its own %s, is one bar, hidden from assistive technology',
    async (own) => {
      const doc = await render(own);
      expect(
        bars(doc).map((bar) => [
          bar.getAttribute('aria-hidden'),
          bar.hasAttribute('data-slot-bar'),
        ]),
      ).toEqual([['true', true]]);
    },
  );

  it.each([false, true])(
    'with a cartridge of its own %s, holds nothing that can take the focus, and no style',
    async (own) => {
      const doc = await render(own);
      expect(
        doc.querySelectorAll('a, button, input, select, textarea, [tabindex], [style], style'),
      ).toHaveLength(0);
    },
  );

  it('is a slot and a light for a page with no cartridge, with nothing in the slot', async () => {
    const doc = await render(false);
    const [bar] = bars(doc);
    expect(inside(bar)).toEqual(['slot-bar-slot', 'slot-bar-light']);
    expect([bar?.hasAttribute('data-plugged'), bar?.getAttribute('class')]).toEqual([
      false,
      'slot-bar',
    ]);
    expect(doc.querySelector('.slot-bar-slot')?.hasAttribute('data-slot')).toBe(true);
    expect(doc.querySelectorAll('#own-cartridge')).toHaveLength(0);
  });

  it('loads the script that takes its cartridge out, and only with a cartridge of its own', async () => {
    const scripts = async (own: boolean) =>
      [...(await render(own)).querySelectorAll('script')].map((script) =>
        script.getAttribute('src'),
      );
    expect(await scripts(true)).toEqual([expect.stringContaining('/PlugIn.astro')]);
    expect(await scripts(false)).toEqual([]);
  });

  it('holds the cartridge it is given above the slot, and says that it is plugged in', async () => {
    const doc = await render(true);
    const [bar] = bars(doc);
    expect(inside(bar)).toEqual(['slot-bar-bay', 'slot-bar-slot', 'slot-bar-light']);
    expect([bar?.hasAttribute('data-plugged'), bar?.getAttribute('class')]).toEqual([
      true,
      'slot-bar slot-bar--own',
    ]);
    expect(
      doc.querySelectorAll(
        '.slot-bar-bay > .slot-bar-cart[data-slot-cart] > .slot-bar-mini > #own-cartridge',
      ),
    ).toHaveLength(1);
  });
});
