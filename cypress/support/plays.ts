// Every animation that a page's scripts start, noted from before the first of them runs, and held
// where it begins: a flight is over in under a second, and a test looks at it for longer. The test
// then moves it where it wants it, or lets it end.

export type Play = {
  element: Element;
  frames: number;
  duration: number;
  direction: string;
  animation: Animation;
};

export type Recording = Window & { plays?: Play[] };

/** From the next page load on, and on every page after it. */
export function holdPlays(): void {
  cy.on('window:before:load', (window) => {
    const page = window as unknown as Recording & typeof globalThis;
    const plays: Play[] = [];
    page.plays = plays;
    const animate = page.Element.prototype.animate;
    page.Element.prototype.animate = function held(
      this: Element,
      keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
      options?: number | KeyframeAnimationOptions,
    ): Animation {
      const animation = animate.call(this, keyframes, options);
      animation.pause();
      const effect = animation.effect as KeyframeEffect;
      const { duration, direction } = effect.getTiming();
      plays.push({
        element: this,
        frames: effect.getKeyframes().length,
        duration: Number(duration),
        direction: direction ?? 'normal',
        animation,
      });
      return animation;
    };
  });
}
