import { rowId } from './cartridge';
import type { Album, Photo, PhotoExif, PhotoSource } from './photos-schema';

/**
 * The `sizes` of a polaroid in the home page's row (PhotoGrid.astro): a sixth of the page's frame,
 * at its widest and then as it narrows, a third of it, and half the window, each less the paper.
 */
export const LATEST_SIZES =
  '(min-width: 95.5rem) 12.5rem, (min-width: 75rem) calc(16.7vw - 3.5rem), (min-width: 62rem) calc(14vw - 1.5rem), (min-width: 40rem) calc(28vw - 1rem), calc(50vw - 2.75rem)';

/** The `sizes` of a photo on an album's page: as tall as the table allows, as wide as its proportions make it. */
export function collageSizes(photo: Pick<Photo, 'width' | 'height'>): string {
  const ratio = photo.width / photo.height;
  const times = (tall: number): number => Math.round(tall * ratio * 100) / 100;
  // 14rem, or 46vw where the window is narrower than 487px, where the two meet (ThumbnailPicture.astro).
  return `(max-width: 487px) ${times(46)}vw, ${times(14)}rem`;
}

export const albumHref = (slug: string): string => `/photos/${slug}`;
export const photoHref = (slug: string, id: string): string => `${albumHref(slug)}#${id}`;

/** The class that paints a photo's dominant colour behind it while it loads. */
export const placeholderClass = (id: string): string => `ph-${id}`;

const albumDate = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** `2025-06-14` as `June 2025`. UTC both ways, so the first of a month never slips into the last. */
export function formatAlbumDate(isoDate: string): string {
  return albumDate.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatPhotoCount(count: number): string {
  return count === 1 ? '1 photo' : `${count} photos`;
}

/** How large a file is, as the link to it says: in kB below a megabyte, in MB with one decimal from there. */
export function formatFileSize(bytes: number): string {
  const kilobytes = Math.round(bytes / 1000);
  return kilobytes < 1000 ? `${kilobytes} kB` : `${(kilobytes / 1000).toFixed(1)} MB`;
}

/**
 * How many photos an album has and from what month, as a sentence: what stands for the description
 * of an album that has none.
 */
export function photosFrom(album: Pick<Album, 'date' | 'photos'>): string {
  return `${formatPhotoCount(album.photos.length)} from ${formatAlbumDate(album.date)}.`;
}

/**
 * The most lights the rail of a list of albums has. With their padding 18 are 456px, which a window
 * 40rem tall, the least that shows a rail, has room for.
 */
const MOST_LIGHTS = 18;

/**
 * The lights of the rail of a list of albums (ShelfRail.astro), from the albums newest first: one
 * for each month, leading to the first album of that month in the list. While there are more than
 * 18, the oldest year still shown by month becomes one light, named by the year.
 */
export function albumLights(
  albums: readonly Pick<Album, 'slug' | 'date'>[],
): { id: string; name: string }[] {
  const months = new Map<string, { id: string; name: string; year: string }>();
  for (const { slug, date } of albums) {
    const month = date.slice(0, 7);
    if (months.has(month)) continue;
    const id = rowId(albumHref(slug));
    months.set(month, { id, name: formatAlbumDate(date), year: date.slice(0, 4) });
  }

  const lights = [...months.values()];
  while (lights.length > MOST_LIGHTS) {
    const year = lights.findLast((light) => light.name !== light.year)?.year;
    const first = lights.find((light) => light.year === year);
    if (year === undefined || first === undefined) break;
    const count = lights.filter((light) => light.year === year).length;
    lights.splice(lights.indexOf(first), count, { ...first, name: year });
  }
  return lights.map(({ id, name }) => ({ id, name }));
}

/** What a polaroid's margin says: the camera's name, the lens, and the settings in the order of the EXIF line. */
export type CameraData = {
  camera?: string | undefined;
  lens?: string | undefined;
  settings?: string | undefined;
};

const joined = (parts: readonly (string | undefined)[]): string | undefined =>
  parts.filter((part) => part !== undefined).join(' · ') || undefined;

/** A photo's camera data, or undefined where it recorded none. The date stays in the manifest, unshown. */
export function cameraData(exif: PhotoExif | undefined): CameraData | undefined {
  if (exif === undefined) return undefined;
  const { camera, lens, focalLength, aperture, shutter, iso } = exif;
  const settings = joined([
    focalLength,
    aperture,
    shutter,
    iso === undefined ? undefined : `ISO ${iso}`,
  ]);
  if (camera === undefined && lens === undefined && settings === undefined) return undefined;
  return { camera, lens, settings };
}

/** The EXIF line under a lightbox photo: the camera data in one line. */
export function formatExifLine(exif: PhotoExif | undefined): string | undefined {
  const data = cameraData(exif);
  return data && joined([data.camera, data.lens, data.settings]);
}

export const srcset = (sources: readonly PhotoSource[]): string =>
  sources.map(({ src, w }) => `${src} ${w}w`).join(', ');

/** The widest WebP, which every browser can show full size. The schema guarantees at least one. */
export function largestWebp(photo: Photo): string {
  const widest = photo.sources.webp.reduce((best, source) => (source.w > best.w ? source : best));
  return widest.src;
}

/** The schema guarantees `coverId` names one of the album's photos. */
export function coverPhoto(album: Album): Photo {
  const cover = album.photos.find((photo) => photo.id === album.coverId);
  if (cover === undefined) throw new Error(`Album "${album.slug}" has no photo ${album.coverId}`);
  return cover;
}

export type PhotoGridItem = {
  photo: Photo;
  href: string;
  /** What the viewer says of the photo, and the file that it offers to download, if there is one. */
  lightbox?:
    | {
        caption?: string | undefined;
        exifLine?: string | undefined;
        download?: { href: string; name: string; size: string } | undefined;
      }
    | undefined;
  /** What the photo's polaroid says of it, where its album shows its EXIF. */
  cameraData?: CameraData | undefined;
};

/** Grid items for an album page: each links to the full image, which the lightbox opens. */
export function lightboxItems(album: Album): PhotoGridItem[] {
  return album.photos.map((photo, index) => ({
    photo,
    href: largestWebp(photo),
    lightbox: {
      caption: photo.caption,
      exifLine: album.showExif ? formatExifLine(photo.exif) : undefined,
      download: photo.fullSize && {
        href: photo.fullSize.src,
        name: `${album.slug}-${String(index + 1).padStart(2, '0')}.jpg`,
        size: formatFileSize(photo.fullSize.bytes),
      },
    },
    cameraData: album.showExif ? cameraData(photo.exif) : undefined,
  }));
}

/** Grid items for the home page: each deep-links to its place in the album, with no lightbox. */
export function latestItems(album: Album, count = 6): PhotoGridItem[] {
  return album.photos.slice(0, count).map((photo) => ({
    photo,
    href: photoHref(album.slug, photo.id),
    cameraData: album.showExif ? cameraData(photo.exif) : undefined,
  }));
}
