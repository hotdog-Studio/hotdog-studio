// What the viewer's script (src/scripts/lightbox.ts) decides. It ships to the browser, so it
// imports nothing.

/**
 * Which format the browser chose for the picture it shows from `currentSrc`, by whether the AVIF
 * list offers that address. The ending does not say: under `astro dev` an address has none.
 */
export function formatShown(currentSrc: string, avif: string | undefined): 'avif' | 'webp' {
  const offered = (avif ?? '').split(', ').some((candidate) => {
    const [address] = candidate.split(' ');
    // An empty address would resolve to the page's own.
    return !!address && new URL(address, currentSrc).href === currentSrc;
  });
  return offered ? 'avif' : 'webp';
}
