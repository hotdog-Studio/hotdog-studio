// What the accessibility gate does to a page, for its control.

// A picture at the end of the page with nothing to say what it is, which axe has to report.
export function addPictureWithNoText(): void {
  cy.document().then((page) => {
    const picture = page.createElement('img');
    picture.src = '/favicon.svg';
    page.body.append(picture);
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
