import * as albumActions from '../actions/album';
import * as homeActions from '../actions/home';
import * as lightboxActions from '../actions/lightbox';
import * as siteActions from '../actions/site';
import * as albumPage from '../pages/album';
import * as lightboxPage from '../pages/lightbox';
import * as servedPage from '../pages/served';
import * as sitePage from '../pages/site';

describe('Lightbox', () => {
  it('opens on click with the photo, its counter and caption', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.dialog().should('be.visible').and('have.attr', 'aria-label', 'Photo viewer');
    lightboxPage.image().should('have.attr', 'alt', 'Fixture: a mustard gradient');
    lightboxPage.counter().should('have.text', '1 / 3');
    lightboxPage.caption().should('have.text', 'Fixture caption one.');
  });

  // The link holds the picture alone, and covers the whole paper round it.
  it("opens on a click on a polaroid's margin, on that photo, with its caption and EXIF line", () => {
    albumActions.visit('album-newer');
    albumActions.openPhotoFromMargin(1);
    lightboxPage.dialog().should('be.visible');
    lightboxPage.counter().should('have.text', '1 / 3');
    lightboxPage.caption().should('have.text', 'Fixture caption one.');
    lightboxPage
      .exif()
      .should('have.text', 'FixtureCam X1 · Fixture 35mm F1.8 · 35 mm · f/1.8 · 1/250 s · ISO 100');
  });

  // A checker of contrast looks through a ground that is not solid, to whatever picture of the page
  // lies behind, and then cannot judge the viewer's words.
  it('lays the open viewer on a ground that lets nothing of the page through', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.dialog().should('have.css', 'background-color', 'rgb(10, 10, 10)');
  });

  it('sets no inline styles while it is open', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.dialog().should('be.visible');
    sitePage.styledInline().should('have.length', 0);
  });

  it('opens from the keyboard with Enter', { browser: '!webkit' }, () => {
    albumActions.visit('album-newer');
    albumActions.focusPhoto(2);
    siteActions.pressEnter();
    lightboxPage.dialog().should('be.visible');
    lightboxPage.counter().should('have.text', '2 / 3');
  });

  it(
    'the arrow keys and the buttons move between photos, wrapping at both ends',
    { browser: '!webkit' },
    () => {
      albumActions.visit('album-newer');
      albumActions.openPhoto(1);
      lightboxPage.counter().should('have.text', '1 / 3');
      lightboxActions.pressRight();
      lightboxPage.counter().should('have.text', '2 / 3');
      lightboxActions.next();
      lightboxPage.counter().should('have.text', '3 / 3');
      lightboxActions.next();
      lightboxPage.counter().should('have.text', '1 / 3');
      lightboxActions.pressLeft();
      lightboxPage.counter().should('have.text', '3 / 3');
      lightboxActions.previous();
      lightboxPage.counter().should('have.text', '2 / 3');
    },
  );

  it(
    'the arrow keys still move after a click on the photo itself',
    { browser: { family: 'chromium' } },
    () => {
      albumActions.visit('album-newer');
      albumActions.openPhoto(1);
      // The photo can't take focus, so every engine moves focus to the dialog itself, as WebKit
      // also does for a click on a button. The keys must still reach the lightbox from there.
      lightboxActions.clickPhoto();
      // Only a real click moves focus, so a simulated one cannot pass this.
      lightboxPage.dialog().should('have.focus');
      lightboxActions.pressRight();
      lightboxPage.counter().should('have.text', '2 / 3');
    },
  );

  it('moving to a photo without a caption hides the caption', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.caption().should('have.text', 'Fixture caption one.');
    lightboxActions.next();
    lightboxPage.counter().should('have.text', '2 / 3');
    lightboxPage.caption().should('not.be.visible');
  });

  it(
    'Esc closes it, clears the hash and returns focus to the thumbnail that opened it',
    { browser: '!webkit' },
    () => {
      albumActions.visit('album-newer');
      albumActions.openPhoto(1);
      lightboxActions.pressRight();
      lightboxPage.counter().should('have.text', '2 / 3');
      lightboxActions.closeWithEsc();
      lightboxPage.dialog().should('not.be.visible');
      albumPage.thumbnail(1).should('have.focus');
      sitePage.address().should('eq', '/photos/album-newer');
    },
  );

  it('the Close button does the same', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxActions.next();
    lightboxPage.counter().should('have.text', '2 / 3');
    lightboxActions.close();
    lightboxPage.dialog().should('not.be.visible');
    albumPage.thumbnail(1).should('have.focus');
    sitePage.address().should('eq', '/photos/album-newer');
  });

  it('closing still works after more moves than the history rate limit allows', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.dialog().should('be.visible');
    // WebKit refuses history updates after about 100 in 10 seconds, and Firefox after about 200.
    // 119 moves from the first of three photos end on the third, which shows the burst happened.
    // 120 moves are more than WebKit allows and fewer than Firefox does, so only the webkit pass
    // can catch the loss of the lightbox's batching. If that pass ever goes, raise the burst past
    // 200: 239 moves also end on the third photo.
    lightboxActions.nextInOneBurst(119);
    lightboxPage.counter().should('have.text', '3 / 3');
    lightboxActions.next();
    lightboxPage.counter().should('have.text', '1 / 3');
    lightboxActions.close();
    lightboxPage.dialog().should('not.be.visible');
    albumPage.thumbnail(1).should('have.focus');
    sitePage.address().should('eq', '/photos/album-newer');
  });

  it('a held arrow key moves once, not once per repeat', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxActions.keyDown('ArrowRight');
    lightboxPage.counter().should('have.text', '2 / 3');
    // While a key is held, each further keydown arrives with `repeat` set.
    lightboxActions.keyDown('ArrowRight', { repeat: true });
    // A fresh press lands after the repeat: back on 1 if the repeat was ignored, 2 if it moved.
    lightboxActions.keyDown('ArrowLeft');
    lightboxPage.counter().should('have.text', '1 / 3');
  });

  it('the hash follows the photo, and loading the album with it opens that photo', () => {
    albumActions.visit('album-newer');
    // The ids of album-newer's three photos are read in grid order, so there have to be three.
    albumPage.thumbnails().should('have.length', 3);
    albumPage.photoId(1).then((first) => {
      albumPage.photoId(2).then((second) => {
        albumActions.openPhoto(1);
        sitePage.address().should('eq', `/photos/album-newer#${first}`);
        lightboxActions.next();
        sitePage.address().should('eq', `/photos/album-newer#${second}`);

        // A visit that changes only the hash of the same URL doesn't reload the page, so the
        // script wouldn't start again. Leaving for another page first makes the next visit a real
        // load.
        homeActions.visit();
        albumActions.visit('album-newer', second);
        lightboxPage.dialog().should('be.visible');
        lightboxPage.counter().should('have.text', '2 / 3');
        lightboxActions.close();
        albumPage.thumbnail(2).should('have.focus');
      });
    });
  });

  it('an album URL whose hash is not a photo opens nothing', () => {
    // The skip link's target, a stale or unknown id, and an escape that can't be decoded. If any
    // of them makes the script throw, Cypress fails the test for the uncaught error.
    for (const hash of ['main', '0000000000', '%E0%A4%A']) {
      homeActions.visit();
      albumActions.visit('album-newer', hash);
      sitePage.h1Texts().should((texts) => {
        expect(texts, hash).to.deep.equal(['Fixture newer album']);
      });
      lightboxPage.dialog().should((dialog) => {
        expect(dialog, hash).to.match(':hidden');
      });
    }
  });

  it('shows the EXIF line only in albums with showExif', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage
      .exif()
      .should('have.text', 'FixtureCam X1 · Fixture 35mm F1.8 · 35 mm · f/1.8 · 1/250 s · ISO 100');

    albumActions.visit('album-older');
    albumActions.openPhoto(1);
    lightboxPage.dialog().should('be.visible');
    lightboxPage.counter().should('have.text', '1 / 2');
    lightboxPage.exif().should('not.be.visible');
  });

  it('offers the photo on show as a file, by its album and place, and says how large the file is', () => {
    const fileOf = (id: string): RegExp =>
      new RegExp(`^/photos/album-newer/${id}-full-[0-9a-f]{8}\\.jpg$`);
    albumActions.visit('album-newer');
    albumPage.photoId(1).then((first) => {
      albumPage.photoId(2).then((second) => {
        albumActions.openPhoto(1);
        lightboxPage
          .downloadLink()
          .should('have.attr', 'download', 'album-newer-01.jpg')
          .and('have.attr', 'href')
          .and('match', fileOf(first));
        lightboxPage.downloadText().should('match', /^Download full size \(\d+ kB\)$/);
        lightboxActions.next();
        lightboxPage
          .downloadLink()
          .should('have.attr', 'download', 'album-newer-02.jpg')
          .and('have.attr', 'href')
          .and('match', fileOf(second));
      });
    });
  });

  it('has no such link on a photo that its album keeps back, and does not lose the focus with it', () => {
    albumActions.visit('album-older');
    albumActions.openPhoto(2);
    lightboxPage.downloadLink().should('have.attr', 'download', 'album-older-02.jpg');
    lightboxActions.focusDownload();
    lightboxActions.keyDown('ArrowLeft');
    lightboxPage.counter().should('have.text', '1 / 2');
    lightboxPage.links().should('not.exist');
    // The arrow keys are heard only while the focus is somewhere in the viewer.
    lightboxPage.closeButton().should('have.focus');
    lightboxActions.keyDown('ArrowRight');
    lightboxPage.counter().should('have.text', '2 / 2');
    lightboxPage.downloadLink().should('be.visible');
  });

  // The second photo's original lies on its side. Playwright's WebKit saves no file for Cypress.
  it(
    'a click on the link saves the whole photo, upright, and the viewer stays on it',
    { browser: '!webkit' },
    () => {
      albumActions.visit('album-newer');
      albumActions.openPhoto(2);
      lightboxActions.download();
      lightboxPage
        .savedPhotoSize('album-newer-02.jpg')
        .should('deep.equal', { width: 600, height: 900 });
      lightboxPage.dialog().should('be.visible');
      lightboxPage.counter().should('have.text', '2 / 3');
    },
  );

  // The link comes first, and Enter on it would save a file.
  it('opens with the focus on Close', () => {
    albumActions.visit('album-newer');
    albumActions.openPhoto(1);
    lightboxPage.closeButton().should('have.focus');
  });

  it('preloads the neighbouring photos, once each, in the format the browser chose', () => {
    albumActions.visit('album-newer');
    // The ids of album-newer's three photos are read in grid order, so there have to be three.
    albumPage.thumbnails().should('have.length', 3);
    albumPage.photoId(1).then((first) => {
      albumPage.photoId(2).then((second) => {
        albumPage.photoId(3).then((third) => {
          albumActions.openPhoto(1);

          // The next photo, and the previous one, wrapped round from the end.
          lightboxPage.preloadLinks().should('have.length', 2);
          lightboxPage.preloadSrcsets().should((srcsets) => {
            for (const id of [second, third]) {
              expect(
                srcsets.some((srcset) => srcset.includes(id)),
                `a preload of ${id}`,
              ).to.equal(true);
            }
          });
          // The preloads use the format the browser picked for the photo on show, never both.
          lightboxPage.imageFormat().then((format) => {
            lightboxPage.preloadSrcsets().should((srcsets) => {
              // Counted here too, so that an empty list cannot pass the loop.
              expect(srcsets).to.have.length(2);
              for (const srcset of srcsets) {
                for (const candidate of srcset.split(', '))
                  expect(candidate).to.contain(`.${format} `);
              }
            });
          });
          lightboxPage.sizedPreloadLinks().should('have.length', 2);

          // On the second photo, only the first is new: the third was preloaded already. Both
          // links are added together, so a count of 3 can't be seen on the way to a duplicate's 4.
          lightboxActions.next();
          lightboxPage.counter().should('have.text', '2 / 3');
          lightboxPage.preloadLinks().should('have.length', 3);
          lightboxPage.preloadSrcsets().should((srcsets) => {
            expect(srcsets.at(-1)).to.contain(first);
          });
        });
      });
    });
  });

  it('a modified click keeps the browser default and leaves the lightbox closed', () => {
    albumActions.visit('album-newer');
    albumActions.ctrlClickPhoto(1);
    // A Ctrl+click belongs to the browser, which opens the image in a new tab.
    albumPage.lastClickWasLeftToTheBrowser().should('eq', true);
    lightboxPage.dialog().should('not.be.visible');
  });

  it('the photo sits inside the viewport, between the bar and the buttons', () => {
    albumActions.visit('album-newer');
    // The portrait photo: the tallest, so the likeliest to push past the buttons.
    albumActions.openPhoto(2);
    lightboxPage.counter().should('have.text', '2 / 3');
    sitePage.viewportSize().then((viewport) => {
      lightboxPage.photoAndButtonBoxes().should((layout) => {
        const { image, close, next } = layout;
        expect(image.x).to.be.at.least(0);
        expect(image.x + image.width).to.be.at.most(viewport.width);
        expect(image.y).to.be.at.least(close.y + close.height);
        expect(image.y + image.height).to.be.at.most(next.y);
        expect(next.y + next.height).to.be.at.most(viewport.height);
      });
    });
  });

  for (const width of [320, 390]) {
    it(`the counter, the link and Close stand side by side over the photo, ${width}px wide`, () => {
      siteActions.resizeTo(width, 568);
      albumActions.visit('album-newer');
      albumActions.openPhoto(1);
      lightboxPage.barBoxes().should(({ counter, download, close, image }) => {
        expect(counter.x).to.be.at.least(0);
        expect(download.x).to.be.at.least(counter.x + counter.width);
        expect(close.x).to.be.at.least(download.x + download.width);
        expect(close.x + close.width).to.be.at.most(width);
        // Neither the counter nor the link is broken into two lines.
        expect(counter.height).to.be.below(30);
        expect(download.height).to.equal(close.height);
        expect(image.y).to.be.at.least(close.y + close.height);
      });
    });
  }

  // The viewer's script and the slot's (plug-in.cy.ts).
  it('the album page ships two external module scripts and no inline script', () => {
    servedPage.inlineScripts('/photos/album-newer').should('have.length', 0);
    servedPage.moduleScripts('/photos/album-newer').should('have.length', 2);
  });
});
