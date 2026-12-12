import { deflateSync } from 'node:zlib';

/** CRC-32 as PNG chunks need it. */
function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

type Rgb = [number, number, number];

/** A PNG with a vertical blend of two colours: synthetic, so free to use. */
export function gradientPng(
  width: number,
  height: number,
  top: Rgb,
  bottom: Rgb,
): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  const rows: Buffer[] = [];
  for (let y = 0; y < height; y += 1) {
    const share = y / Math.max(1, height - 1);
    const pixel = top.map((from, i) =>
      Math.round(from + (bottom[i] - from) * share),
    );
    const row = Buffer.alloc(1 + width * 3);
    for (let x = 0; x < width; x += 1) row.set(pixel, 1 + x * 3);
    rows.push(row);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Pictures used for photos, posts and activities, all visibly different. */
const COLOURS: [Rgb, Rgb][] = [
  [
    [14, 116, 144],
    [251, 191, 36],
  ],
  [
    [30, 64, 175],
    [244, 114, 182],
  ],
  [
    [120, 53, 15],
    [253, 224, 71],
  ],
  [
    [6, 78, 59],
    [167, 243, 208],
  ],
  [
    [88, 28, 135],
    [251, 146, 60],
  ],
  [
    [15, 23, 42],
    [125, 211, 252],
  ],
];

export function samplePng(index: number): Buffer {
  const [top, bottom] = COLOURS[index % COLOURS.length];
  return gradientPng(960, 600, top, bottom);
}

/** A real 16x16 JPEG; browsers open it and the upload rule accepts it. */
const JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAA' +
  'AAA6ABAAMAAAAB//8AAKACAAQAAAABAAAAEKADAAQAAAABAAAAEAAAAAD/7QA4UGhvdG9zaG9w' +
  'IDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAEAAQAw' +
  'EiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMF' +
  'BQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKC' +
  'kqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeY' +
  'mZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/' +
  'j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAEC' +
  'dwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Nj' +
  'c4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKj' +
  'pKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAE' +
  'MAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4O' +
  'Dw8PDw8PDw8PD//bAEMBAgMDBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEB' +
  'AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAf/aAAwDAQACEQMRAD8A8J/sP/Zo/sP/AGa9' +
  'g/sP/Zo/sP8A2a2/128x/wDEMv7h/9k=';

export const sampleJpg = (): Buffer => Buffer.from(JPEG_BASE64, 'base64');

/** The smallest file PDF readers accept; it must be refused as an image. */
const PDF =
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
  '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
  '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\n' +
  'trailer<</Root 1 0 R>>\n%%EOF\n';

/** IMG: the upload test files the evaluator asks for, by file name. */
export function testFiles(): Record<string, Buffer> {
  const files: Record<string, Buffer> = {
    'valid.jpg': sampleJpg(),
    'valid.png': samplePng(0),
    'doc.pdf': Buffer.from(PDF),
    // Over the 5 MB limit, with a valid JPEG at the start.
    'big.jpg': Buffer.concat([sampleJpg(), Buffer.alloc(6 * 1024 * 1024)]),
    'airline-logo.png': gradientPng(256, 256, [14, 116, 144], [8, 47, 73]),
  };
  for (let i = 0; i < 6; i += 1) files[`image-${i + 1}.png`] = samplePng(i);
  return files;
}
