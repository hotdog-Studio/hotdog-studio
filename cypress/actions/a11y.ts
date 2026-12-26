// What the accessibility gate does to a page, for its control.

// A picture at the end of the page with nothing to say what it is, which axe has to report.
export function addPictureWithNoText(): void {
  cy.document().then((page) => {
    const picture = page.createElement('img');
    picture.src = '/favicon.svg';
    page.body.append(picture);
  });
}
