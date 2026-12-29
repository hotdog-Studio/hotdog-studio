// What a visitor does on a project page.
import * as projectPage from '../pages/project';
import { watchNextClick } from '../support/default-action';
import * as siteActions from './site';

// The hash, where there is one, is a screenshot's id: the address of that picture on its own.
export function visit(slug: string, hash?: string): void {
  siteActions.visit(`/projects/${slug}${hash === undefined ? '' : `#${hash}`}`);
}

export function openScreenshot(position: number): void {
  projectPage.screenshotLink(position).click();
}

/**
 * Gives each file that the screenshots' links offer the viewer an address that nothing has asked for
 * yet, so that what the viewer then fetches does not hang on what the browser's cache holds.
 */
export function readdressViewerFiles(count: number): void {
  const mark = `?fresh=${Date.now()}`;
  for (let position = 1; position <= count; position += 1) {
    projectPage.screenshotLink(position).then(($link) => {
      const data = $link[0]?.dataset ?? {};
      for (const list of ['avif', 'webp']) {
        data[list] = data[list]?.replace(/ (\d+w)/g, `${mark} $1`);
      }
    });
  }
}

// A Ctrl+click, watched, so that projectPage can say what became of it.
export function ctrlClickScreenshot(position: number): void {
  watchNextClick();
  projectPage.screenshotLink(position).click({ ctrlKey: true });
}

/** A click at the top of another project's cartridge, on its emblem's band and not on its title. */
export function openMoreProjectByItsCartridge(name: string): void {
  projectPage.moreProjectCartridge(name).click('top');
}

/**
 * Brings the foot of a badge's picture into view, which lies below its link: what a script or a screen
 * reader may do.
 */
export function scrollToFootOfBadge(name: string): void {
  projectPage.sourceImage(name).then(($badge) => {
    $badge[0]?.scrollIntoView({ block: 'end' });
  });
}

export function focusMoreProject(name: string): void {
  projectPage.moreProjectLink(name).focus();
}

/** Ends the transition by which another project's cartridge is rising. */
export function finishMoreProjectRise(name: string): void {
  projectPage.moreProjectCartridge(name).then(($cartridge) => {
    for (const animation of $cartridge[0]?.getAnimations() ?? []) animation.finish();
  });
}
