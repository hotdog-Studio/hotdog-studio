// A real key press, a real mouse and a turn of its wheel, for what a simulated event cannot do: Esc
// closing a dialog, a click moving focus, a pointer being over something, and a page scrolling. The
// DevTools protocol sends each to the browser itself.

function devtools(command: string, params: Record<string, unknown>): void {
  cy.then(() => Cypress.automation('remote:debugger:protocol', { command, params }));
}

// Chrome does what a key does only when it is sent with its code, through the DevTools protocol.
function pressWithItsCode(key: string, code: number): void {
  const sent = { key, code: key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
  devtools('Input.dispatchKeyEvent', { type: 'keyDown', ...sent });
  devtools('Input.dispatchKeyEvent', { type: 'keyUp', ...sent });
}

/** A real Esc, which closes a dialog (design §4.3). */
export function pressEscape(): void {
  if (Cypress.browser.family === 'chromium') pressWithItsCode('Escape', 27);
  else cy.press(Cypress.Keyboard.Keys.ESC);
}

/** A real End or Home, which scrolls the page. */
export function pressToEnd(key: 'End' | 'Home'): void {
  if (Cypress.browser.family === 'chromium') pressWithItsCode(key, key === 'End' ? 35 : 36);
  else cy.press(Cypress.Keyboard.Keys[key === 'End' ? 'END' : 'HOME']);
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

// The element, and where the middle of what the window shows of it is in the runner's own window,
// which is where the protocol counts from. Chromium only (design §4.2).
function middleOf($element: JQuery<HTMLElement>): { element: HTMLElement; x: number; y: number } {
  if (Cypress.browser.family !== 'chromium') {
    throw new Error(`A real mouse needs a Chromium browser, not ${Cypress.browser.name}`);
  }
  const element = $element[0];
  const pageWindow = element?.ownerDocument.defaultView;
  if (!element || !pageWindow) throw new Error('A real mouse was given no element');
  const { box: frameBox, scale } = frameOf(pageWindow);
  const box = element.getBoundingClientRect();
  // Of a thing part of which is outside the window, the middle of the part that is in it.
  const middle = (from: number, to: number, room: number) =>
    (Math.max(from, 0) + Math.min(to, room)) / 2;
  return {
    element,
    x: frameBox.left + middle(box.left, box.right, pageWindow.innerWidth) * scale,
    y: frameBox.top + middle(box.top, box.bottom, pageWindow.innerHeight) * scale,
  };
}

/** A real mouse moved over the middle of what shows of the element. Chromium only. */
export function realHover(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  target.then(($element) => {
    const { x, y } = middleOf($element);
    devtools('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  });
}

/** A real mouse taken to the corner of the runner's window, which is off the page. */
export function realPointerAway(): void {
  if (Cypress.browser.family !== 'chromium') return;
  devtools('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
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
 * A real mouse click on the middle of what shows of the element, which has to receive it. Chromium
 * only (design §4.2).
 */
export function realClick(target: Cypress.Chainable<JQuery<HTMLElement>>): void {
  target.then(($element) => {
    const { element, x, y } = middleOf($element);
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
