import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { getPixel, sampleImageBytes, type RgbaPixel } from '../src/image/pixelMatrix';

const fixtureDir = path.resolve(process.cwd(), 'tests', 'fixtures');
const pngFixture = path.join(fixtureDir, 'step4-sample.png');
const jpgFixture = path.join(fixtureDir, 'step4-sample.jpg');

const pngPixels: RgbaPixel[][] = [
  [
    { r: 255, g: 0, b: 0, a: 255 },
    { r: 0, g: 255, b: 0, a: 255 },
    { r: 0, g: 0, b: 255, a: 255 }
  ],
  [
    { r: 255, g: 255, b: 0, a: 255 },
    { r: 0, g: 0, b: 0, a: 0 },
    { r: 255, g: 255, b: 255, a: 128 }
  ]
];

const jpgPixels: RgbaPixel[][] = [[{ r: 96, g: 96, b: 96, a: 255 }]];

function flattenRows(rows: RgbaPixel[][]): Uint8Array {
  return Uint8Array.from(rows.flatMap((row) => row.flatMap((pixel) => [pixel.r, pixel.g, pixel.b, pixel.a])));
}

async function writePngFixture() {
  await mkdir(fixtureDir, { recursive: true });

  const image = new PNG({ width: 3, height: 2 });
  image.data = Buffer.from(flattenRows(pngPixels));

  await writeFile(pngFixture, PNG.sync.write(image));
}

async function writeJpgFixture() {
  await mkdir(fixtureDir, { recursive: true });

  const encoded = jpeg.encode(
    {
      width: 1,
      height: 1,
      data: Buffer.from(flattenRows(jpgPixels))
    },
    100
  );

  await writeFile(jpgFixture, encoded.data);
}

describe('Step 4 image reading and pixel sampling', () => {
  it('reads a fixed PNG into the expected RGBA matrix', async () => {
    await writePngFixture();

    const matrix = sampleImageBytes(await readFile(pngFixture), { fileName: pngFixture });

    expect(matrix.width).toBe(3);
    expect(matrix.height).toBe(2);
    expect(matrix.pixels).toEqual(pngPixels);
    expect(getPixel(matrix, 2, 1)).toEqual({ r: 255, g: 255, b: 255, a: 128 });
  });

  it('reads a fixed JPG into an RGBA matrix', async () => {
    await writeJpgFixture();

    const matrix = sampleImageBytes(await readFile(jpgFixture), { fileName: jpgFixture });

    expect(matrix.width).toBe(1);
    expect(matrix.height).toBe(1);
    expect(getPixel(matrix, 0, 0)).toEqual({ r: 96, g: 96, b: 96, a: 255 });
  });

  it('rejects unsupported image bytes', () => {
    expect(() => sampleImageBytes(Uint8Array.from([1, 2, 3]), { fileName: 'note.txt' })).toThrow(
      'Unsupported image format'
    );
  });
});
