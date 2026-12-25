import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import type { SocialImage } from './seo';

/** The widest a preview picture is made. */
const MAX_WIDTH = 1200;

/** A content image as a link preview shows it: a PNG, scaled down to fit and never enlarged. */
export async function socialImage(image: ImageMetadata, alt: string): Promise<SocialImage> {
  const { src } = await getImage({
    src: image,
    format: 'png',
    width: Math.min(MAX_WIDTH, image.width),
  });
  return { src, alt };
}
