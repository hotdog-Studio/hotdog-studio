// What the accessibility gate does to a page, for its control.

function pictureWithNoText(page: Document): HTMLImageElement {
  const picture = page.createElement('img');
  picture.src = '/favicon.svg';
  return picture;
}

// A picture at the end of the page with nothing to say what it is, which axe has to report.
export function addPictureWithNoText(): void {
  cy.document().then((page) => {
    page.body.append(pictureWithNoText(page));
  });
}

// The same, on the first card of the first deck.
export function addPictureWithNoTextToACard(): void {
  cy.document().then((page) => {
    page.querySelector('[data-deck-card] article')?.append(pictureWithNoText(page));
  });
}

// The cards behind the front one of each deck, not drawn.
export function hideCardsBehind(): void {
  cy.document().then((page) => {
    const behind = '[data-deck-card]:not([data-pos="0"])';
    for (const card of page.querySelectorAll<HTMLElement>(behind)) card.style.visibility = 'hidden';
  });
}

// The cards' summaries in a colour that barely shows on a card, for the print media alone: that is the
// plain grid. Not the card's own colour: of a text in that, axe says only that it cannot decide.
export function fadeSummariesInTheGrid(): void {
  cy.document().then((page) => {
    const style = page.createElement('style');
    style.textContent =
      '@media print { [data-deck-card] .summary { color: var(--color-border); } }';
    page.head.append(style);
  });
}

// Words with a picture behind them. axe cannot tell what colour is behind each letter, so it can
// neither pass nor fail their contrast.
export function addTextOverAPicture(): void {
  cy.document().then((page) => {
    const words = page.createElement('p');
    words.id = 'text-over-a-picture';
    words.textContent = 'Words over a picture';
    words.style.backgroundImage = 'url(/favicon.svg)';
    page.body.append(words);
  });
}

// Words on their way to a colour that barely shows, and still black when the audit is asked for.
export function addWordsStillFading(): void {
  cy.document().then((page) => {
    const words = page.createElement('p');
    words.id = 'words-still-fading';
    words.textContent = 'Words still fading';
    words.style.background = 'white';
    page.body.append(words);
    // In one step at the end, so that until then they are as black as at the start.
    words.animate([{ color: 'black' }, { color: 'silver' }], {
      duration: 1500,
      easing: 'steps(1)',
      fill: 'forwards',
    });
  });
}
