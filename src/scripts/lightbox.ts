/*
 * The lightbox (spec §4.6), of an album and of the screenshots on an item's page. It enhances the
 * links marked `data-lightbox-item`, which work without it: each leads to its picture at full size,
 * and this opens that picture in Lightbox.astro's <dialog> instead.
 *
 * The CSP (spec §10.2) blocks inline styles, including any set from script, so nothing here
 * touches `style`. Elements are built with DOM APIs, never innerHTML, and an empty line is hidden
 * with the `hidden` attribute.
 */

import { formatShown } from '../lib/lightbox';

/** Sets a line's text, and hides the line when there is none, so it takes no room. */
function setLine(line: HTMLElement, text: string | undefined): void {
  line.textContent = text ?? '';
  line.hidden = line.textContent === '';
}

/**
 * Points the viewer's download link at the file of the photo on show, and says how large it is. An
 * album can keep a photo back, which then has no file, and the link is not there while it is on show.
 */
function offer(link: HTMLAnchorElement, item: HTMLAnchorElement): void {
  const { download, downloadName = '', downloadSize } = item.dataset;
  link.hidden = download === undefined;
  if (download === undefined) return;
  link.href = download;
  link.download = downloadName;
  const size = link.querySelector('[data-lightbox-size]');
  if (size !== null) size.textContent = `(${downloadSize})`;
}

/** How wide a link's picture is drawn, as `sizes` says it: where it says nothing, the window. */
function sizesOf(item: HTMLAnchorElement): string {
  return item.dataset.sizes ?? '100vw';
}

function source(type: string, srcset: string | undefined, sizes: string): HTMLSourceElement {
  const element = document.createElement('source');
  element.type = type;
  element.srcset = srcset ?? '';
  element.sizes = sizes;
  return element;
}

/**
 * Points the URL at a picture, or at the page with an empty hash, without adding a history entry.
 * Browsers limit how often a page may do this: WebKit throws a SecurityError after about 100 calls
 * in 10 seconds, and Firefox after about 200. The hash is only a convenience for sharing, so a
 * refused update is ignored rather than allowed to break the lightbox. Moves are also batched, so
 * the limits aren't reached in the first place (see HASH_DELAY_MS).
 */
function replaceHash(hash: string): void {
  try {
    history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
  } catch {
    // Rate-limited: the URL keeps its previous hash.
  }
}

/** How long moves must pause before the hash follows them. */
const HASH_DELAY_MS = 250;

/** The URL's fragment, decoded. A malformed escape, such as `#%`, is no picture's id: it is ''. */
function fragment(): string {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return '';
  }
}

function enhance(): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog[data-lightbox]');
  const items = [...document.querySelectorAll<HTMLAnchorElement>('a[data-lightbox-item]')];
  if (dialog === null || items.length === 0) return;

  const counter = dialog.querySelector('.counter');
  const caption = dialog.querySelector<HTMLElement>('.caption');
  const exif = dialog.querySelector<HTMLElement>('.exif');
  const slot = dialog.querySelector('[data-lightbox-picture]');
  const close = dialog.querySelector<HTMLElement>('[data-lightbox-close]');
  // Only an album's viewer has it.
  const download = dialog.querySelector<HTMLAnchorElement>('[data-lightbox-download]');
  if (counter === null || caption === null || exif === null || slot === null || close === null) {
    return;
  }

  let current = 0;
  let opener: HTMLAnchorElement | undefined;
  const preloaded = new Set<number>();
  const wrap = (index: number): number => (index + items.length) % items.length;

  // Fetches the pictures either side of the one on show, once each, so moving to them is instant.
  // They use the format the browser chose for this one, so it never fetches both AVIF and WebP, and
  // each is asked for at the width it will be shown at, or the browser could fetch a second file.
  const preloadNeighbours = (index: number, currentSrc: string): void => {
    const format = formatShown(currentSrc, items[index]?.dataset.avif);
    for (const neighbour of [wrap(index - 1), wrap(index + 1)]) {
      const item = items[neighbour];
      const srcset = item?.dataset[format];
      if (item === undefined || srcset === undefined) continue;
      if (neighbour === index || preloaded.has(neighbour)) continue;
      preloaded.add(neighbour);
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.setAttribute('imagesrcset', srcset);
      link.setAttribute('imagesizes', sizesOf(item));
      document.head.append(link);
    }
  };

  const show = (index: number): void => {
    const item = items[index];
    if (item === undefined) return;
    current = index;

    const picture = document.createElement('picture');
    const sizes = sizesOf(item);
    picture.append(
      source('image/avif', item.dataset.avif, sizes),
      source('image/webp', item.dataset.webp, sizes),
    );
    const img = document.createElement('img');
    img.width = Number(item.dataset.width);
    img.height = Number(item.dataset.height);
    img.alt = item.querySelector('img')?.alt ?? '';
    // currentSrc is only known once the image has loaded.
    img.addEventListener('load', () => preloadNeighbours(index, img.currentSrc), { once: true });
    // The <img> joins its sources before it gets a src. Given a src on its own, it would start
    // fetching that file before it saw the AVIF source.
    picture.append(img);
    img.src = item.href;
    slot.replaceChildren(picture);

    counter.textContent = `${index + 1} / ${items.length}`;
    setLine(caption, item.dataset.caption);
    setLine(exif, item.dataset.exif);
    if (download === null) return;
    const focused = document.activeElement === download;
    offer(download, item);
    // The focus would go with the link, and the arrow keys are heard only while it is in the dialog.
    if (focused && download.hidden) close.focus();
  };

  // Opening and closing update the hash at once. A move updates it only once moves pause for
  // HASH_DELAY_MS, so a quick run of presses or clicks costs one history update, not one each.
  // Updates from moves are then at least that far apart, at most 40 in any 10 seconds, which keeps
  // the rate limits (see replaceHash) out of reach, so closing can always clear the hash.
  let pendingHash: number | undefined;
  const hashOf = (index: number): string => `#${items[index]?.id ?? ''}`;
  const hashNow = (hash: string): void => {
    window.clearTimeout(pendingHash);
    replaceHash(hash);
  };
  const hashSoon = (hash: string): void => {
    window.clearTimeout(pendingHash);
    pendingHash = window.setTimeout(() => replaceHash(hash), HASH_DELAY_MS);
  };

  const open = (index: number, from: HTMLAnchorElement): void => {
    opener = from;
    show(index);
    hashNow(hashOf(index));
    if (!dialog.open) dialog.showModal();
  };

  // With one photo there is nowhere to go, and Lightbox.astro renders no Previous or Next.
  const move = (step: number): void => {
    if (items.length < 2) return;
    const index = wrap(current + step);
    show(index);
    hashSoon(hashOf(index));
  };

  items.forEach((item, index) => {
    item.addEventListener('click', (event) => {
      // Only a plain primary click opens the lightbox. A modified or middle click keeps the
      // browser's own action, such as opening the photo in a new tab. Enter on a focused link
      // fires a plain click, so the keyboard comes this way too.
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      open(index, item);
    });
  });

  dialog.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => move(-1));
  dialog.querySelector('[data-lightbox-next]')?.addEventListener('click', () => move(1));
  close.addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    // A modified arrow belongs to the browser: Alt+← is Back.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    // A held key repeats 11 to 33 times a second. Each repeat would fetch a full-size picture, so
    // only a fresh press moves.
    if (event.repeat) return;
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });

  // Esc fires `cancel` and then `close`; the Close button's dialog.close() fires `close` alone.
  dialog.addEventListener('close', () => {
    // The dialog would restore focus to whatever had it before it opened, but WebKit doesn't
    // focus a link when it is clicked, so that can't be relied on to be the link that opened it.
    // Focus comes first, so nothing that goes wrong with the URL can stop it.
    opener?.focus();
    hashNow('');
  });

  // A shared address with a picture's id, such as /photos/<album>#<photoId>, opens that picture.
  // Any other hash, such as #main from the skip link or a stale id, is ignored.
  const id = fragment();
  const linked = items.findIndex((item) => item.id === id);
  const link = items[linked];
  if (link !== undefined) open(linked, link);
}

enhance();
