import { describe, expect, it } from 'vitest';
import {
  albumHref,
  albumLights,
  cameraData,
  collageSizes,
  coverPhoto,
  formatAlbumDate,
  formatFileSize,
  formatExifLine,
  formatPhotoCount,
  largestWebp,
  latestItems,
  lightboxItems,
  photoHref,
  photosFrom,
  placeholderClass,
  srcset,
} from '../../src/lib/photos';
import { makeAlbum, makePhoto } from '../support/photo-manifest';

describe('hrefs', () => {
  it('links an album and a photo within it', () => {
    expect(albumHref('summer')).toBe('/photos/summer');
    expect(photoHref('summer', '0123456789')).toBe('/photos/summer#0123456789');
  });
  it('names the placeholder class after the photo id', () => {
    expect(placeholderClass('0123456789')).toBe('ph-0123456789');
  });
});

describe('formatAlbumDate', () => {
  it.each([
    ['2025-06-14', 'June 2025'],
    ['2024-09-01', 'September 2024'],
    // The first of the month would fall into December if the date were read in local time.
    ['2025-01-01', 'January 2025'],
  ])('formats %s as %s', (iso, expected) => {
    expect(formatAlbumDate(iso)).toBe(expected);
  });
});

describe('formatPhotoCount', () => {
  it('pluralises', () => {
    expect(formatPhotoCount(1)).toBe('1 photo');
    expect(formatPhotoCount(3)).toBe('3 photos');
  });
});

describe('formatFileSize', () => {
  it.each([
    [83_600, '84 kB'],
    [999_600, '1.0 MB'],
    [1_000_000, '1.0 MB'],
    [5_149_000, '5.1 MB'],
    [15_600_000, '15.6 MB'],
  ])('writes %i bytes as %s', (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });
});

const everything = {
  camera: 'FixtureCam X1',
  lens: 'Fixture 35mm F1.8',
  focalLength: '35 mm',
  aperture: 'f/1.8',
  shutter: '1/250 s',
  iso: 100,
  takenOn: '2025-06-14',
};

describe('photosFrom', () => {
  it('says how many photos an album has and from what month', () => {
    expect(photosFrom(makeAlbum({ date: '2025-06-14' }))).toBe('3 photos from June 2025.');
    expect(photosFrom(makeAlbum({ date: '2024-09-01', photos: [makePhoto()] }))).toBe(
      '1 photo from September 2024.',
    );
  });
});

describe('cameraData', () => {
  it('gives the camera, the lens and the settings, leaving out the date', () => {
    expect(cameraData(everything)).toEqual({
      camera: 'FixtureCam X1',
      lens: 'Fixture 35mm F1.8',
      settings: '35 mm · f/1.8 · 1/250 s · ISO 100',
    });
  });
  it.each([
    ['a camera alone', { camera: 'FixtureCam X1' }, { camera: 'FixtureCam X1' }],
    ['a lens alone', { lens: 'Fixture 35mm F1.8' }, { lens: 'Fixture 35mm F1.8' }],
    ['settings alone', { aperture: 'f/2', iso: 200 }, { settings: 'f/2 · ISO 200' }],
    ['a focal length alone', { focalLength: '35 mm' }, { settings: '35 mm' }],
    ['a shutter speed alone', { shutter: '1/250 s' }, { settings: '1/250 s' }],
  ])('gives %s when the photo has no more', (_what, exif, expected) => {
    // toEqual takes a property that is undefined as one that is not there.
    expect(cameraData(exif)).toEqual(expected);
  });
  it('is undefined for a photo that recorded none of the six', () => {
    expect(cameraData(undefined)).toBeUndefined();
    expect(cameraData({})).toBeUndefined();
    expect(cameraData({ takenOn: '2025-06-14' })).toBeUndefined();
  });
});

describe('formatExifLine', () => {
  it('joins the camera, the lens and the settings, and leaves out the date', () => {
    expect(formatExifLine(everything)).toBe(
      'FixtureCam X1 · Fixture 35mm F1.8 · 35 mm · f/1.8 · 1/250 s · ISO 100',
    );
  });
  it('gives a photo with no lens the line without one', () => {
    const exif = { camera: 'Sony A7 III', focalLength: '35 mm', aperture: 'f/1.8', iso: 100 };
    expect(formatExifLine(exif)).toBe('Sony A7 III · 35 mm · f/1.8 · ISO 100');
  });
  it('skips absent fields', () => {
    expect(formatExifLine({ aperture: 'f/2' })).toBe('f/2');
    expect(formatExifLine({ lens: 'FE 35mm', takenOn: '2025-06-14' })).toBe('FE 35mm');
  });
  it('is undefined when nothing is shown', () => {
    expect(formatExifLine({})).toBeUndefined();
    expect(formatExifLine(undefined)).toBeUndefined();
    expect(formatExifLine({ takenOn: '2025-06-14' })).toBeUndefined();
  });
});

// As tall as the table allows, so the width follows from the photo's shape.
describe('collageSizes', () => {
  it.each([
    [3000, 2000, '(max-width: 487px) 69vw, 21rem'],
    [2000, 3000, '(max-width: 487px) 30.67vw, 9.33rem'],
    [4000, 3000, '(max-width: 487px) 61.33vw, 18.67rem'],
  ])('gives a %s by %s photo %s', (width, height, expected) => {
    expect(collageSizes({ width, height })).toBe(expected);
  });
});

describe('srcset and largestWebp', () => {
  it('writes a srcset', () => {
    expect(
      srcset([
        { w: 480, src: '/photos/a/0123456789-480.webp' },
        { w: 960, src: '/photos/a/0123456789-960.webp' },
      ]),
    ).toBe('/photos/a/0123456789-480.webp 480w, /photos/a/0123456789-960.webp 960w');
  });
  it('picks the widest WebP even when the list is unsorted', () => {
    const photo = makePhoto({
      sources: {
        avif: [{ w: 480, src: '/photos/a/0123456789-480.avif' }],
        webp: [
          { w: 960, src: '/photos/a/0123456789-960.webp' },
          { w: 1920, src: '/photos/a/0123456789-1920.webp' },
          { w: 480, src: '/photos/a/0123456789-480.webp' },
        ],
      },
    });
    expect(largestWebp(photo)).toBe('/photos/a/0123456789-1920.webp');
  });
});

describe('coverPhoto', () => {
  it('returns the photo named by coverId, even when it is not first', () => {
    const album = makeAlbum();
    const second = album.photos[1];
    expect(coverPhoto({ ...album, coverId: second?.id ?? '' })).toBe(second);
  });
});

describe('lightboxItems', () => {
  it('links each photo to its largest WebP and passes the caption through', () => {
    const photo = makePhoto({ caption: 'Low tide' });
    const [item] = lightboxItems(makeAlbum({ photos: [photo], coverId: photo.id }));
    expect(item?.href).toBe(largestWebp(photo));
    expect(item?.lightbox?.caption).toBe('Low tide');
  });
  it('includes the EXIF line only when the album shows EXIF', () => {
    const photo = makePhoto({ exif: { camera: 'Sony A7 III', iso: 100 } });
    const base = { photos: [photo], coverId: photo.id };
    expect(lightboxItems(makeAlbum({ ...base, showExif: true }))[0]?.lightbox?.exifLine).toBe(
      'Sony A7 III · ISO 100',
    );
    expect(
      lightboxItems(makeAlbum({ ...base, showExif: false }))[0]?.lightbox?.exifLine,
    ).toBeUndefined();
  });
  it('offers the photos that have a file to download, under a name that says which photo of which album it is', () => {
    const [first, third] = [makePhoto({ id: '0123456789' }), makePhoto({ id: '2123456789' })];
    const photos = [first, makePhoto({ id: '1123456789', fullSize: undefined }), third];
    const items = lightboxItems(makeAlbum({ slug: 'summer-2025', photos }));
    expect(items.map((item) => item.lightbox?.download)).toEqual([
      { href: first?.fullSize?.src, name: 'summer-2025-01.jpg', size: '5.1 MB' },
      undefined,
      { href: third?.fullSize?.src, name: 'summer-2025-03.jpg', size: '5.1 MB' },
    ]);
  });
});

describe('the camera data of an item', () => {
  const photo = makePhoto({ exif: { camera: 'Sony A7 III', lens: 'FE 35mm F1.8', iso: 100 } });
  const base = { photos: [photo], coverId: photo.id };
  const expected = { camera: 'Sony A7 III', lens: 'FE 35mm F1.8', settings: 'ISO 100' };

  it.each([
    ['lightboxItems', lightboxItems],
    ['latestItems', latestItems],
  ])('%s carries it only for an album that shows its EXIF', (_name, items) => {
    expect(items(makeAlbum({ ...base, showExif: true }))[0]?.cameraData).toEqual(expected);
    expect(items(makeAlbum({ ...base, showExif: false }))[0]?.cameraData).toBeUndefined();
  });
});

describe('latestItems', () => {
  it('takes the first six photos in order, linking to their place in the album', () => {
    const photos = Array.from({ length: 8 }, (_, n) => makePhoto({ id: `${n}123456789` }));
    const album = makeAlbum({ slug: 'summer', photos, coverId: '0123456789' });
    const items = latestItems(album);
    expect(items.map((item) => item.photo.id)).toEqual(photos.slice(0, 6).map((p) => p.id));
    for (const item of items) {
      expect(item.href).toBe(`/photos/summer#${item.photo.id}`);
      expect(item.lightbox).toBeUndefined();
    }
  });
  it('takes as many as it is asked for', () => {
    const photos = Array.from({ length: 8 }, (_, n) => makePhoto({ id: `${n}123456789` }));
    expect(latestItems(makeAlbum({ photos, coverId: '0123456789' }), 5)).toHaveLength(5);
  });
});

// The lights of the rail on the list of albums: one for each month, newest first as the list is.
describe('albumLights', () => {
  // One album for each date given, newest first, as the manifest lists them.
  const albums = (...dates: string[]) =>
    dates
      .toSorted()
      .toReversed()
      .map((date, index) => ({ slug: `album-${index + 1}`, date }));
  // So many months of a year, the latest in December.
  const months = (year: number, count: number) =>
    Array.from({ length: count }, (_, i) => `${year}-${String(12 - i).padStart(2, '0')}-10`);
  const names = (lights: readonly { name: string }[]) => lights.map((light) => light.name);

  it('gives one light for each month, named as an album\u2019s date is, newest first', () => {
    const list = albums('2026-12-28', '2026-12-02', '2026-11-30', '2024-09-01');
    expect(albumLights(list)).toEqual([
      { id: 'row-album-1', name: 'December 2026' },
      { id: 'row-album-3', name: 'November 2026' },
      { id: 'row-album-4', name: 'September 2024' },
    ]);
  });

  // 29 albums of 17 months in three years.
  it('gives 29 albums of 17 months 17 lights, each leading to the first album of its month', () => {
    const dates = [...months(2026, 5), ...months(2025, 7), ...months(2024, 5)];
    const list = albums(...dates, ...dates.slice(0, 12));
    expect(list).toHaveLength(29);
    const lights = albumLights(list);
    expect(lights).toHaveLength(17);
    expect(lights.map(({ id }) => id)).toEqual(
      lights.map(({ name }) => {
        const first = list.find(({ date }) => formatAlbumDate(date) === name);
        return `row-${first?.slug}`;
      }),
    );
  });

  it('keeps 18 months as 18 lights', () => {
    const list = albums(...months(2026, 12), ...months(2025, 6));
    expect(albumLights(list)).toHaveLength(18);
  });

  it('makes the oldest year one light, named by the year, when there are 19 months', () => {
    const list = albums(...months(2026, 12), ...months(2025, 4), ...months(2024, 3));
    const lights = albumLights(list);
    expect(lights).toHaveLength(17);
    expect(names(lights.slice(-5))).toEqual([
      'December 2025',
      'November 2025',
      'October 2025',
      'September 2025',
      '2024',
    ]);
    // It leads to the newest of that year, which is the first of it in the list.
    expect(lights.at(-1)?.id).toBe('row-album-17');
  });

  it('goes on to the next oldest year while there are still more than 18', () => {
    // A year of one month makes no fewer lights of itself.
    const list = albums(...months(2026, 12), ...months(2025, 6), ...months(2024, 1));
    const lights = albumLights(list);
    expect(names(lights.slice(-3))).toEqual(['January 2026', '2025', '2024']);
    expect(lights).toHaveLength(14);
    expect(lights.slice(-2).map(({ id }) => id)).toEqual(['row-album-13', 'row-album-19']);
  });

  it('gives albums of a single month one light, and so no rail', () => {
    expect(albumLights(albums('2026-12-28', '2026-12-02'))).toEqual([
      { id: 'row-album-1', name: 'December 2026' },
    ]);
    expect(albumLights([])).toEqual([]);
  });
});
