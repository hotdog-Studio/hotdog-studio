// The contrast of the words that axe cannot judge as they lie: on the front card of each deck, which
// other cards cover in part, and on the polaroids. It is worked out from the colours as computed, the
// words' and that of what lies behind them, both mixed with the page's ground at the opacity they are
// drawn at. The other cards of a deck are shaded and covered by design, and the accessibility gate
// judges their words in the plain grid.

export interface Words {
  readonly words: string;
  /** The contrast the words have, and the one WCAG asks of text of their size. */
  readonly ratio: number;
  readonly needs: number;
  readonly opacity: number;
}

type Colour = readonly [red: number, green: number, blue: number, alpha: number];

// Any colour the browser can say, as red, green and blue in sRGB and an alpha, by painting it.
function painter(document: Document): (colour: string) => Colour {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser gives no canvas to work colours out on');
  return (colour) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = colour;
    context.fillRect(0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(0, 0, 1, 1).data;
    return [red, green, blue, alpha / 255];
  };
}

// `top` laid over `under`, which is solid.
const over = (top: Colour, under: Colour, opacity = top[3]): Colour => [
  top[0] * opacity + under[0] * (1 - opacity),
  top[1] * opacity + under[1] * (1 - opacity),
  top[2] * opacity + under[2] * (1 - opacity),
  1,
];

function luminance([red, green, blue]: Colour): number {
  const [r = 0, g = 0, b = 0] = [red, green, blue].map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (one: Colour, other: Colour): number => {
  const [light = 0, dark = 0] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

// The words of the front cards and of the polaroids that show between the header and the bar, with
// the contrast each has.
export function wordsOfCardsAndPolaroids(page: Window): Words[] {
  const { document } = page;
  const paint = painter(document);
  const style = (element: Element) => page.getComputedStyle(element);
  const ground = paint(style(document.body).backgroundColor);
  const solid = ground[3] === 1 ? ground : paint(style(document.documentElement).backgroundColor);
  const top = document.querySelector('header.site-header')?.getBoundingClientRect().bottom ?? 0;
  const bottom =
    page.innerHeight - Number.parseFloat(style(document.documentElement).scrollPaddingBottom);
  const found: Words[] = [];

  for (const holder of document.querySelectorAll(
    '[data-deck-card][data-pos="0"] .cart-face, .polaroid',
  )) {
    const walker = document.createTreeWalker(holder, 4 /* text */);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      const words = node.textContent?.trim() ?? '';
      if (!element || words === '' || !element.checkVisibility()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      if (box.height === 0 || box.bottom <= top || box.top >= bottom) continue;

      let opacity = 1;
      let zoom = 1;
      const behind: Colour[] = [];
      for (let up: Element | null = element; up; up = up.parentElement) {
        const computed = style(up);
        opacity *= Number(computed.opacity);
        zoom *= Number(computed.zoom) || 1;
        if ((behind.at(-1)?.[3] ?? 0) < 1) behind.push(paint(computed.backgroundColor));
      }
      // The face of a cartridge that is turned away.
      if (opacity < 0.05) continue;
      const background = behind.reduceRight((under, layer) => over(layer, under), solid);
      const { color, fontSize, fontWeight } = style(element);
      const text = over(paint(color), background);
      const size = Number.parseFloat(fontSize) * zoom;
      const large = size >= 24 || (size >= 18.66 && Number(fontWeight) >= 700);
      const ratio = contrast(over(text, solid, opacity), over(background, solid, opacity));
      found.push({
        words,
        ratio: Math.round(ratio * 100) / 100,
        needs: large ? 3 : 4.5,
        opacity: Math.round(opacity * 100) / 100,
      });
    }
  }
  return found;
}
