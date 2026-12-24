import { describe, expect, it } from 'vitest';
import { METADATA_CHUNKS, chunkTypes, metadataChunks } from '../support/png-chunks';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// One chunk: a four-byte length, a four-letter type, the data, and a four-byte checksum that the
// reader does not check.
const chunk = (type: string, data = Buffer.alloc(0)) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  return Buffer.concat([length, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)]);
};
const png = (...chunks: Buffer[]) => Buffer.concat([SIGNATURE, ...chunks]);

describe('chunkTypes', () => {
  it('reads the chunk types of a PNG in order, whatever their length', () => {
    const file = png(
      chunk('IHDR', Buffer.alloc(13)),
      chunk('tEXt', Buffer.from('Author\0Someone')),
      chunk('IDAT', Buffer.alloc(5)),
      chunk('IEND'),
    );
    expect(chunkTypes(file)).toEqual(['IHDR', 'tEXt', 'IDAT', 'IEND']);
  });
  it('refuses a file that is not a PNG', () => {
    expect(() => chunkTypes(Buffer.from('not a png at all'))).toThrow('not a PNG');
  });
});

describe('metadataChunks', () => {
  it('lists the chunks that can carry text, EXIF, a timestamp or a colour profile', () => {
    expect(METADATA_CHUNKS).toEqual(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'iCCP']);
  });
  it.each(METADATA_CHUNKS)('finds a %s chunk', (type) => {
    expect(
      metadataChunks(png(chunk('IHDR', Buffer.alloc(13)), chunk(type), chunk('IEND'))),
    ).toEqual([type]);
  });
  it('finds none in a PNG that has only its picture', () => {
    const file = png(
      chunk('IHDR', Buffer.alloc(13)),
      chunk('IDAT', Buffer.alloc(5)),
      chunk('IEND'),
    );
    expect(metadataChunks(file)).toEqual([]);
  });
});
