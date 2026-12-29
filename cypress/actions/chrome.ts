// What only Chrome can be told, through its DevTools protocol: the gates that use these run in
// Chrome alone.
import { devtools } from '../support/devtools';
import { emulateMedia, emulateScheme, type Scheme } from '../support/emulate-media';

export type { Scheme };

// The scheme is the browser's, not the page's: nothing on the site switches it. Motion is turned
// down with it, so that a picture never catches a transition half way.
export function showIn(scheme: Scheme): void {
  emulateMedia(scheme);
}

/** The scheme with motion left as it is, for what is to be seen as a visitor sees it. */
export function showSchemeInMotion(scheme: Scheme): void {
  emulateScheme(scheme);
}

// Chrome keeps no file from one page to the next. With a larger copy of a photo at hand it draws
// that one scaled down, and which copies are at hand depends on what was looked at before.
export function forgetFiles(): void {
  devtools('Network.clearBrowserCache', {});
  devtools('Network.setCacheDisabled', { cacheDisabled: true });
}

// The page as it would be printed, in the light scheme unless another is asked for.
export function showPrinted(scheme: Scheme = 'light'): void {
  emulateMedia(scheme, 'print');
}

/** The main pointer is a finger, as on a phone: media queries say so, and pages hear touches. */
export function useAFinger(): void {
  devtools('Emulation.setTouchEmulationEnabled', { enabled: true });
}

/** The main pointer is the mouse again, as it is before a test asks for a finger. */
export function useTheMouse(): void {
  devtools('Emulation.setTouchEmulationEnabled', { enabled: false });
}

// The reader's own text size: the size a browser is set to, which rem and the media queries in rem
// both go by. 16px is what Chrome comes with.
export function setTextSize(pixels: number): void {
  devtools('Page.setFontSizes', { fontSizes: { standard: pixels, fixed: (pixels * 13) / 16 } });
}

// The same with no word about motion, so that what keeps still is what keeps still on paper.
export function printWithMotion(): void {
  devtools('Emulation.setEmulatedMedia', { media: 'print', features: [] });
}

// Windows' contrast themes: the browser draws the page in a few colours of the system's own.
export function forceColours(): void {
  devtools('Emulation.setEmulatedMedia', {
    features: [{ name: 'forced-colors', value: 'active' }],
  });
}

// Takes back what showIn(), showPrinted(), printWithMotion() and forceColours() asked for.
export function showAsUsual(): void {
  devtools('Emulation.setEmulatedMedia', { features: [] });
}
