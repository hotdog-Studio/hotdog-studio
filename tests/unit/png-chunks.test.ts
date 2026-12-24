import { describe, expect, it } from 'vitest';
import { PICTURE_CHUNKS, chunkTypes, metadataChunks } from '../support/png-chunks';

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
  it('allows only the chunks that are the picture or say how to draw it', () => {
    expect(PICTURE_CHUNKS).toEqual([
      'IHDR',
      'PLTE',
      'IDAT',
      'IEND',
      'tRNS',
      'sRGB',
      'gAMA',
      'cHRM',
      'pHYs',
    ]);
  });
  // Text, EXIF, a timestamp and a colour profile.
  it.each(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'iCCP'])('reports a %s chunk', (type) => {
    const file = png(chunk('IHDR', Buffer.alloc(13)), chunk(type), chunk('IEND'));
    expect(metadataChunks(file)).toEqual([type]);
  });
  // Content credentials, and a chunk private to one tool.
  it.each(['caBX', 'vpAg'])('reports a %s chunk, which the list does not name', (type) => {
    const file = png(chunk('IHDR', Buffer.alloc(13)), chunk(type), chunk('IEND'));
    expect(metadataChunks(file)).toEqual([type]);
  });
  it.each(PICTURE_CHUNKS)('does not report a %s chunk', (type) => {
    const file = png(chunk('IHDR', Buffer.alloc(13)), chunk(type), chunk('IEND'));
    expect(metadataChunks(file)).toEqual([]);
  });
  it('reports several chunks in file order', () => {
    const file = png(
      chunk('IHDR', Buffer.alloc(13)),
      chunk('tEXt'),
      chunk('IDAT', Buffer.alloc(5)),
      chunk('tIME'),
      chunk('IEND'),
    );
    expect(metadataChunks(file)).toEqual(['tEXt', 'tIME']);
  });
});
