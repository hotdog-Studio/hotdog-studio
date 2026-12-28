// Waits until nothing on the page is still on its way to a new style. With motion turned down, a
// change of scheme or of media type is a transition of 0.01ms (global.css), which still takes a frame,
// and an inherited colour takes one for each element down: axe would read a value from half way there.
// An animation that has ended and holds its last frame is not one that is running.
export function settled(page: Window): Promise<void> {
  return new Promise((resolve) => {
    const wait = (): void => {
      page.requestAnimationFrame(() => {
        const moving = page.document.getAnimations().some((one) => one.playState === 'running');
        if (moving) wait();
        else resolve();
      });
    };
    wait();
  });
}
