import { describe, expect, it, vi } from 'vitest';
import Home from '../../src/pages/index.astro';
import { renderPage } from '../support/render';

// The home page's content, made up: it comes from the content collections and the photo pipeline,
// which only a build runs. One side project with no picture, so that nothing asks for an image.
vi.mock('../../src/lib/product-entries', () => ({
  getVisibleProducts: () => Promise.resolve([]),
}));
vi.mock('../../src/lib/side-project-entries', () => ({
  getSideProjectItems: () =>
    Promise.resolve([
      {
        name: 'Tide tracker',
        href: '/side-projects/tide-tracker',
        description: 'When the water turns.',
        badge: 'Private source',
      },
    ]),
}));
vi.mock('../../src/lib/photo-manifest', () => ({
  loadPhotoManifest: () => Promise.resolve({ albums: [] }),
}));

describe('the home page', () => {
  it('lays the side projects in a pile', async () => {
    const doc = await renderPage(Home);
    const deck = doc.querySelector('section[aria-labelledby="side-projects-heading"]');
    expect(deck?.classList.contains('deck--pile')).toBe(true);
  });
});
