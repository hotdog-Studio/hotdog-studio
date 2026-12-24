// The browser passes the suite is run in (design §6).

export interface Pass {
  readonly name: string;
  readonly browser: 'chrome' | 'firefox' | 'webkit';
  readonly viewportWidth: number;
  readonly viewportHeight: number;
}

export const PASSES: readonly Pass[] = [
  { name: 'chrome', browser: 'chrome', viewportWidth: 1280, viewportHeight: 720 },
  { name: 'firefox', browser: 'firefox', viewportWidth: 1280, viewportHeight: 720 },
  { name: 'chrome-phone', browser: 'chrome', viewportWidth: 390, viewportHeight: 844 },
  { name: 'webkit', browser: 'webkit', viewportWidth: 1280, viewportHeight: 720 },
];
