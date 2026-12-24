// A real key press and a real mouse click, for what a simulated event cannot do: Esc closing a
// dialog, and a click moving focus. The DevTools protocol sends both to the browser itself.

function devtools(command: string, params: Record<string, unknown>): void {
  cy.then(() => Cypress.automation('remote:debugger:protocol', { command, params }));
}

/** A real Esc. Chrome needs it sent with its key code, through the DevTools protocol (design §4.3). */
export function pressEscape(): void {
  if (Cypress.browser.family !== 'chromium') {
    cy.press(Cypress.Keyboard.Keys.ESC);
    return;
  }
  const key = {
    key: 'Escape',
    code: 'Escape',
    windowsVirtualKeyCode: 27,
    nativeVirtualKeyCode: 27,
  };
  devtools('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
  devtools('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
}

/** A real mouse click on the middle of the element. Chromium only (design §4.2). */
export function realClick(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  target.then(($element) => {
    if (Cypress.browser.family !== 'chromium') {
      throw new Error(`realClick() needs a Chromium browser, not ${Cypress.browser.name}`);
    }
    const element = $element[0];
    if (element === undefined) throw new Error('realClick() was given no element to click');
    const pageWindow = element.ownerDocument.defaultView;
    // The page sits in a frame that the runner scales and moves, and Cypress hides `frameElement`
    // from the page, so the frame is found from this side.
    const frame = [...(window.top?.document.querySelectorAll('iframe') ?? [])].find(
      (candidate) => candidate.contentWindow === pageWindow,
    );
    if (frame === undefined) {
      throw new Error("realClick() found no frame in the runner that holds the element's page");
    }
    const frameBox = frame.getBoundingClientRect();
    const scale = frameBox.width / frame.offsetWidth;
    const box = element.getBoundingClientRect();
    const x = frameBox.left + (box.left + box.width / 2) * scale;
    const y = frameBox.top + (box.top + box.height / 2) * scale;
    devtools('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x,
      y,
      button: 'left',
      clickCount: 1,
    });
    devtools('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x,
      y,
      button: 'left',
      clickCount: 1,
    });
  });
}
