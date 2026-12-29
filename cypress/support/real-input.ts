// A real key press, mouse click and turn of the wheel, for what a simulated event cannot do: Esc
// closing a dialog, a click moving focus, and a page scrolling. The DevTools protocol sends each to
// the browser itself.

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

/**
 * The runner's frame that holds the page, and by how much the runner has scaled it: the page sits in
 * a frame that the runner scales and moves, and Cypress hides `frameElement` from the page, so the
 * frame is found from this side.
 */
function frameOf(pageWindow: Window | null): { box: DOMRect; scale: number } {
  const frame = [...(window.top?.document.querySelectorAll('iframe') ?? [])].find(
    (candidate) => candidate.contentWindow === pageWindow,
  );
  if (frame === undefined) {
    throw new Error("Found no frame in the runner that holds the element's page");
  }
  const box = frame.getBoundingClientRect();
  return { box, scale: box.width / frame.offsetWidth };
}

/**
 * A real turn of the mouse wheel over the middle of the window, `deltaY` downwards, and the wait for
 * the scroll that it starts to end: the page says when that is. Chromium only.
 */
export function realWheel(deltaY: number): void {
  cy.window().then((pageWindow) => {
    if (Cypress.browser.family !== 'chromium') {
      throw new Error(`realWheel() needs a Chromium browser, not ${Cypress.browser.name}`);
    }
    const { box, scale } = frameOf(pageWindow);
    const ended = new Cypress.Promise<void>((resolve) => {
      pageWindow.addEventListener('scrollend', () => resolve(), { once: true });
    });
    devtools('Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      x: box.left + (pageWindow.innerWidth / 2) * scale,
      y: box.top + (pageWindow.innerHeight / 2) * scale,
      deltaX: 0,
      deltaY,
    });
    cy.wrap(ended, { log: false });
  });
}

/**
 * A real mouse click on the middle of the element, which has to receive it. Chromium only
 * (design §4.2).
 */
export function realClick(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  target.then(($element) => {
    if (Cypress.browser.family !== 'chromium') {
      throw new Error(`realClick() needs a Chromium browser, not ${Cypress.browser.name}`);
    }
    const element = $element[0];
    if (element === undefined) throw new Error('realClick() was given no element to click');
    const { box: frameBox, scale } = frameOf(element.ownerDocument.defaultView);
    const box = element.getBoundingClientRect();
    const x = frameBox.left + (box.left + box.width / 2) * scale;
    const y = frameBox.top + (box.top + box.height / 2) * scale;
    // The protocol clicks a point, whatever is there: unlike a Cypress click, it does not refuse a
    // target that is covered or has no box. A click that misses can leave a test green, as one
    // anywhere in the lightbox's dialog moves focus to it. So the element itself has to see it.
    let reached = false;
    const note = (event: MouseEvent) => {
      reached = event.isTrusted;
    };
    element.addEventListener('click', note, { once: true });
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
    // Chrome has dispatched the click by the time it answers the release, so one look is enough.
    cy.then(() => {
      // Still there if no click came.
      element.removeEventListener('click', note);
      if (!reached) {
        const name = Cypress.dom.stringify($element, 'short');
        throw new Error(`The real click did not reach ${name}`);
      }
    });
  });
}
