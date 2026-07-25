import { describe, expect, it } from 'vitest';
import { type PixelMatrix, type RgbaPixel } from '../src/image/pixelMatrix';
import { applyPalette, countVisibleColors } from '../src/image/palette';

function pixel(r: number, g: number, b: number, a = 255): RgbaPixel {
  return { r, g, b, a };
}

const manyColorMatrix: PixelMatrix = {
  width: 5,
  height: 2,
  pixels: [
    [pixel(255, 0, 0), pixel(255, 0, 0), pixel(0, 255, 0), pixel(0, 0, 255), pixel(255, 255, 0)],
    [pixel(0, 255, 255), pixel(255, 0, 255), pixel(32, 32, 32), pixel(128, 128, 128), pixel(0, 0, 0, 0)]
  ]
};

describe('Step 10 palette limitation', () => {
  it('keeps all colors in unlimited mode', () => {
    const result = applyPalette(manyColorMatrix, { paletteMode: 'unlimited' });

    expect(result).toBe(manyColorMatrix);
    expect(countVisibleColors(result)).toBe(8);
  });

  it('limits visible colors to 8 colors', () => {
    const result = applyPalette(manyColorMatrix, { paletteMode: 'limited', paletteColorCount: 8 });

    expect(countVisibleColors(result)).toBeLessThanOrEqual(8);
    expect(result.pixels[1][4]).toEqual(pixel(0, 0, 0, 0));
  });

  it('limits visible colors to 16, 32, and 64 colors', () => {
    for (const paletteColorCount of [16, 32, 64] as const) {
      const result = applyPalette(manyColorMatrix, { paletteMode: 'limited', paletteColorCount });

      expect(countVisibleColors(result)).toBeLessThanOrEqual(paletteColorCount);
    }
  });

  it('reduces matrices with more than 8 visible colors', () => {
    const matrix: PixelMatrix = {
      width: 12,
      height: 1,
      pixels: [
        [
          pixel(255, 0, 0),
          pixel(255, 0, 0),
          pixel(0, 255, 0),
          pixel(0, 255, 0),
          pixel(0, 0, 255),
          pixel(0, 0, 255),
          pixel(252, 5, 5),
          pixel(5, 250, 5),
          pixel(4, 4, 250),
          pixel(128, 0, 0),
          pixel(0, 128, 0),
          pixel(0, 0, 128)
        ]
      ]
    };

    const result = applyPalette(matrix, { paletteMode: 'limited', paletteColorCount: 8 });

    expect(countVisibleColors(matrix)).toBeGreaterThan(8);
    expect(countVisibleColors(result)).toBeLessThanOrEqual(8);
  });

  it('keeps transparent-only matrices unchanged in limited mode', () => {
    const matrix: PixelMatrix = {
      width: 2,
      height: 1,
      pixels: [[pixel(0, 0, 0, 0), pixel(255, 255, 255, 0)]]
    };

    const result = applyPalette(matrix, { paletteMode: 'limited', paletteColorCount: 8 });

    expect(result.pixels).toEqual(matrix.pixels);
    expect(countVisibleColors(result)).toBe(0);
  });
});
