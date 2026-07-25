import { describe, expect, it } from 'vitest';
import { type PixelMatrix, type RgbaPixel } from '../src/image/pixelMatrix';
import {
  EXCEL_MAX_COLUMNS,
  EXCEL_MAX_ROWS,
  applySizeMode,
  calculateTargetSize,
  resizePixelMatrix
} from '../src/image/sizeMode';

const red: RgbaPixel = { r: 255, g: 0, b: 0, a: 255 };
const green: RgbaPixel = { r: 0, g: 255, b: 0, a: 255 };
const blue: RgbaPixel = { r: 0, g: 0, b: 255, a: 255 };
const white: RgbaPixel = { r: 255, g: 255, b: 255, a: 255 };

const sourceMatrix: PixelMatrix = {
  width: 4,
  height: 2,
  pixels: [
    [red, red, green, green],
    [blue, blue, white, white]
  ]
};

describe('Step 5 size modes', () => {
  it('calculates target size for width mode with aspect ratio preserved', () => {
    expect(calculateTargetSize({ width: 400, height: 200 }, { sizeMode: 'width', width: 100 })).toEqual({
      width: 100,
      height: 50
    });
  });

  it('calculates target size for exact mode', () => {
    expect(calculateTargetSize({ width: 400, height: 200 }, { sizeMode: 'exact', width: 120, height: 80 })).toEqual({
      width: 120,
      height: 80
    });
  });

  it('calculates target size for fit mode without upscaling', () => {
    expect(calculateTargetSize({ width: 400, height: 200 }, { sizeMode: 'fit', maxWidth: 100, maxHeight: 100 })).toEqual({
      width: 100,
      height: 50
    });
    expect(calculateTargetSize({ width: 40, height: 20 }, { sizeMode: 'fit', maxWidth: 100, maxHeight: 100 })).toEqual({
      width: 40,
      height: 20
    });
  });

  it('calculates target size for original mode', () => {
    expect(calculateTargetSize({ width: 400, height: 200 }, { sizeMode: 'original' })).toEqual({
      width: 400,
      height: 200
    });
  });

  it('resamples a pixel matrix with nearest-neighbor sampling', () => {
    const resized = resizePixelMatrix(sourceMatrix, { width: 2, height: 1 });

    expect(resized).toEqual({
      width: 2,
      height: 1,
      pixels: [[red, green]]
    });
  });

  it('applies size mode and returns a resized target matrix', () => {
    const resized = applySizeMode(sourceMatrix, { sizeMode: 'width', width: 2 });

    expect(resized.width).toBe(2);
    expect(resized.height).toBe(1);
    expect(resized.pixels).toEqual([[red, green]]);
  });

  it('rejects target sizes beyond Excel hard limits', () => {
    expect(() =>
      calculateTargetSize({ width: 100, height: 100 }, { sizeMode: 'exact', width: EXCEL_MAX_COLUMNS + 1, height: 10 })
    ).toThrow('Target width exceeds Excel column limit');

    expect(() =>
      calculateTargetSize({ width: 100, height: 100 }, { sizeMode: 'exact', width: 10, height: EXCEL_MAX_ROWS + 1 })
    ).toThrow('Target height exceeds Excel row limit');
  });

  it('rejects invalid numeric size values', () => {
    expect(() => calculateTargetSize({ width: 100, height: 100 }, { sizeMode: 'width', width: 0 })).toThrow(
      'width must be a positive integer'
    );
  });
});
