/**
 * The chunk types that can carry something other than the picture: text, EXIF, a timestamp or a
 * colour profile.
 */
export const METADATA_CHUNKS = ['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'iCCP'];

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * The types of a PNG's chunks, in file order. A chunk is a big-endian four-byte length, a
 * four-letter type, that many bytes of data and a four-byte checksum.
 */
export function chunkTypes(png: Buffer): string[] {
  if (!png.subarray(0, SIGNATURE.length).equals(SIGNATURE)) throw new Error('not a PNG');
  const types: string[] = [];
  let offset = SIGNATURE.length;
  while (offset + 8 <= png.length) {
    types.push(png.toString('latin1', offset + 4, offset + 8));
    // The length and the type, then the data and its checksum.
    offset += 8 + png.readUInt32BE(offset) + 4;
  }
  return types;
}

/** The chunks of a PNG that are in `METADATA_CHUNKS`. */
export function metadataChunks(png: Buffer): string[] {
  return chunkTypes(png).filter((type) => METADATA_CHUNKS.includes(type));
}
