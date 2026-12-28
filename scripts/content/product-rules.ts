import { readMarkdownFile, scaffoldErrors, scanDirectories } from './markdown-file';

/** The H2 sections every published product page has, in this order. */
export const PRODUCT_H2S = ['What it does', "How it's built", "How it's tested"] as const;

/** What the collection rules need to know about one product file. */
export type ParsedProduct = {
  file: string;
  draft: boolean;
  order: number | undefined;
  h2s: string[];
  hasPromptMarker: boolean;
  /** `TODO(thomas)` appears somewhere in the file, the frontmatter included. */
  hasTodoMarker: boolean;
};

/**
 * Reads the flags, the H2 headings and the two scaffold checks from one product file.
 *
 * The type checks on the flags belong to the per-entry Zod schema, so a value that is not
 * exactly `true` (or a number, for `order`) is simply not counted here.
 */
export function parseProduct(file: string, source: string): ParsedProduct {
  const { data, h2s, hasPromptMarker, hasTodoMarker } = readMarkdownFile(file, source);
  const order = data['order'];
  return {
    file,
    draft: data['draft'] === true,
    order: typeof order === 'number' ? order : undefined,
    h2s,
    hasPromptMarker,
    hasTodoMarker,
  };
}

const fileList = (products: readonly ParsedProduct[]) => products.map((p) => p.file).join(', ');

/** What a file of the collection is called in a message. Side projects follow the same rules. */
export type PageNoun = 'product' | 'side project';

/**
 * The rules that span one collection of products, or of side projects. Drafts are ignored. Shared
 * orders come first, then each file's messages: its H2 message, then its prompt-marker one, then
 * its `TODO(thomas)` one.
 */
export function checkProducts(
  products: readonly ParsedProduct[],
  noun: PageNoun = 'product',
): string[] {
  const published = products.filter((product) => !product.draft);
  const errors: string[] = [];

  const byOrder = new Map<number, ParsedProduct[]>();
  for (const product of published) {
    if (product.order === undefined) continue;
    byOrder.set(product.order, [...(byOrder.get(product.order) ?? []), product]);
  }
  for (const [order, sharing] of [...byOrder].sort(([a], [b]) => a - b)) {
    if (sharing.length > 1) {
      errors.push(
        `order ${order} is used by more than one published ${noun}: ${fileList(sharing)}`,
      );
    }
  }

  for (const product of published) errors.push(...scaffoldErrors(product, PRODUCT_H2S));
  return errors;
}

/**
 * Checks each directory of products, or of side projects, as its own collection, and counts the
 * files it scanned.
 */
export function checkProductDirectories(
  dirs: readonly string[],
  noun: PageNoun = 'product',
): Promise<{ scanned: number; published: number; errors: string[] }> {
  return scanDirectories(dirs, noun, parseProduct, (entries) => checkProducts(entries, noun));
}
