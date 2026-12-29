/*
 * The cartridges at the foot of an entry's page (CartMore.astro). A link there asks for room below it,
 * so that the whole cartridge comes to rest above the bar when the focus reaches it. A browser may
 * leave where it is a link that already shows, as Firefox does, so the page asks for it to be brought
 * into view with that room.
 */
for (const list of document.querySelectorAll('.cart-more')) {
  list.addEventListener('focusin', ({ target }) => {
    // Only focus that shows. A press of the mouse or a finger on a link focuses it too, before the
    // click is made: moving then would slide the link from under the pointer.
    if (target instanceof Element && target.matches(':focus-visible')) {
      target.scrollIntoView({ block: 'nearest' });
    }
  });
}
