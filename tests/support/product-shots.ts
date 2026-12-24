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

/** What an image address asks of the image service, such as its format (`f`) or quality (`q`). */
export const queryOf = (address: string | null | undefined): URLSearchParams =>
  new URL(address ?? '', 'http://unit.test').searchParams;

/** The quality each address in a srcset asks for. */
export const qualitiesIn = (srcset: string | null | undefined): (string | null)[] =>
  (srcset ?? '').split(', ').map((entry) => queryOf(entry.split(' ')[0]).get('q'));
