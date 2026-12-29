// The browser passes the suite is run in (design §6).

export interface Pass {
  readonly name: string;
  readonly browser: 'chrome' | 'firefox' | 'webkit';
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  /** How many of the suite's tests are pending in this pass by design (design §8). */
  readonly pending: number;
}

export const PASSES: readonly Pass[] = [
  { name: 'chrome', browser: 'chrome', viewportWidth: 1280, viewportHeight: 720, pending: 0 },
  { name: 'firefox', browser: 'firefox', viewportWidth: 1280, viewportHeight: 720, pending: 22 },
  { name: 'chrome-phone', browser: 'chrome', viewportWidth: 390, viewportHeight: 844, pending: 0 },
  { name: 'webkit', browser: 'webkit', viewportWidth: 1280, viewportHeight: 720, pending: 34 },
];
