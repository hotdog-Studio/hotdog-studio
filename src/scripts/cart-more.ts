// The other entries at the foot of a page (CartMore.astro): the one whose link takes the focus is
// brought in from under the header and from behind the bar. A browser scrolls to the link, which is
// only the cartridge's title, and Firefox leaves where it is a link already in sight: so the script
// asks for the whole cartridge.

for (const list of document.querySelectorAll('.cart-more')) {
  // The link that still had the focus as the focus left it: the window was left, and not the link.
  // The browser gives the focus back on the visitor's return and says so as of any other move of it,
  // and the page must stay where the visitor left it.
  let kept: EventTarget | null = null;
  list.addEventListener('focusout', ({ target }) => {
    kept = target === document.activeElement ? target : null;
  });
  list.addEventListener('focusin', ({ target }) => {
    const givenBack = target === kept;
    kept = null;
    // Only focus that shows. A press of the mouse or a finger on a link focuses it too, before the
    // click is made: moving then would slide the link from under the pointer.
    if (givenBack || !(target instanceof Element) || !target.matches(':focus-visible')) return;
    target.closest('.cart')?.scrollIntoView({ block: 'nearest' });
    // A cartridge taller than the room between the header and the bar can leave its link out of it.
    target.scrollIntoView({ block: 'nearest' });
  });
}
