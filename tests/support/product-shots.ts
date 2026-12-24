/** Stands in for an imported image: `<Picture>` renders from the size alone in a unit test. */
export const fakeShot = (name: string, width: number, height: number) => ({
  src: `/fake/${name}.png`,
  width,
  height,
  format: 'png' as const,
});

/** The widths a srcset offers, such as ['480w', '960w']. */
export const widthsIn = (srcset: string | null | undefined): (string | undefined)[] =>
  (srcset ?? '').split(', ').map((entry) => entry.split(' ').at(-1));

/** An element's text as a reader sees it: runs of white space are one space, and the ends are trimmed. */
export const textOf = (element: Element | null | undefined): string | undefined =>
  element?.textContent.replace(/\s+/g, ' ').trim();
