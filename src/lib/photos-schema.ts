import { z } from 'astro/zod';
import { nonEmpty } from './schema-helpers';

/**
 * The EXIF fields the site may publish (spec §6.5). Strict, so a field the allowlist should have
 * stopped, such as `gps`, fails here too. This schema is the second guard behind it.
 */
export const photoExifSchema = z.strictObject({
  camera: nonEmpty().optional(),
  lens: nonEmpty().optional(),
  focalLength: nonEmpty().optional(),
  aperture: nonEmpty().optional(),
  shutter: nonEmpty().optional(),
  iso: z.int().positive().optional(),
  takenOn: z.iso.date().optional(),
});
export type PhotoExif = z.output<typeof photoExifSchema>;

/** One encoded width of a photo. The path pins the album, the photo id, the width and the format. */
export const photoSourceSchema = z.strictObject({
  w: z.int().positive(),
  src: z.string().regex(/^\/photos\/[a-z0-9-]+\/[0-9a-f]{10}-\d+\.(avif|webp)$/, {
    error: 'Must be a /photos/<album>/<id>-<width>.avif or .webp path',
  }),
});
export type PhotoSource = z.output<typeof photoSourceSchema>;

const sourceList = () => z.array(photoSourceSchema).min(1);

/** The whole photo, as the file that the viewer offers to download, and how large that file is. */
const fullSizeSchema = z.strictObject({
  src: z.string().regex(/^\/photos\/[a-z0-9-]+\/[0-9a-f]{10}-full-[0-9a-f]{8}\.jpg$/, {
    error: 'Must be a /photos/<album>/<id>-full-<key>.jpg path',
  }),
  bytes: z.int().positive(),
});

export const photoSchema = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{10}$/, { error: 'Must be 10 lower-case hex digits' }),
  alt: nonEmpty(),
  altIsFallback: z.boolean(),
  caption: nonEmpty().optional(),
  width: z.int().positive(),
  height: z.int().positive(),
  dominantColor: z.string().regex(/^#[0-9a-f]{6}$/, { error: 'Must be a #rrggbb colour' }),
  sources: z.strictObject({ avif: sourceList(), webp: sourceList() }),
  /** Not there where the album keeps the photo back (`download: false`). */
  fullSize: fullSizeSchema.optional(),
  exif: photoExifSchema.optional(),
});
export type Photo = z.output<typeof photoSchema>;

export const albumSchema = z
  .strictObject({
    slug: z
      .string()
      .regex(/^[a-z0-9-]+$/, { error: 'Must be lower-case letters, digits and hyphens' }),
    title: nonEmpty(),
    date: z.iso.date(),
    description: nonEmpty().optional(),
    showExif: z.boolean(),
    coverId: z.string(),
    photos: z.array(photoSchema).min(1),
  })
  .superRefine((album, ctx) => {
    if (!album.photos.some((photo) => photo.id === album.coverId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['coverId'],
        message: 'coverId must be the id of one of the album photos',
      });
    }
  });
export type Album = z.output<typeof albumSchema>;

/** The shape of `src/generated/photos.json` (spec §6.5). */
export const photoManifestSchema = z.strictObject({ albums: z.array(albumSchema) });
export type PhotoManifest = z.output<typeof photoManifestSchema>;
