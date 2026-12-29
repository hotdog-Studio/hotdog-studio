// What the visual gate does before it looks at a page.
import { settled } from '../support/settled';

// Nothing on the page is still on its way, as what an entry's page holds is until its cartridge is
// in. The fonts are in, and every picture in view has been decoded: one taken sooner shows the colour
// that stands in for a photo.
//
// Each picture is then laid out afresh. Chrome paints the colour under a photo, or leaves it out,
// by whether the photo had been decoded when the page was painted after it arrived, and it keeps to
// that for the life of the page: nine pixels at each rounded corner come out one way or the other.
// Laid out again once it is decoded, a picture always comes out the same way.
export function settle(): void {
  cy.window().then((window) => settled(window));
  cy.document().then((page) => {
    const height = page.documentElement.clientHeight;
    const inView = Array.from(page.images).filter((image) => {
      const box = image.getBoundingClientRect();
      return box.width > 0 && box.bottom > 0 && box.top < height;
    });
    const decoded = inView.map((image) => image.decode());
    return Promise.all([page.fonts.ready, ...decoded]).then(() => {
      for (const image of inView) {
        const { display } = image.style;
        image.style.display = 'none';
        // Read, so that the picture is dropped from the layout before it returns to it.
        void image.offsetWidth;
        image.style.display = display;
      }
    });
  });
}
