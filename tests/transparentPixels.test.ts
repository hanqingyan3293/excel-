import { describe, expect, it } from 'vitest';
import { type PixelMatrix } from '../src/image/pixelMatrix';
import { isTransparentPixel, pixelToCell, rgbaToArgb, toPixelCellMatrix } from '../src/image/transparentPixels';

const matrix: PixelMatrix = {
  width: 3,
  height: 2,
  pixels: [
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
  ]
};

describe('Step 6 transparent pixel handling', () => {
  it('detects only fully transparent pixels as blank', () => {
    expect(isTransparentPixel({ r: 0, g: 0, b: 0, a: 0 })).toBe(true);
    expect(isTransparentPixel({ r: 255, g: 255, b: 255, a: 128 })).toBe(false);
    expect(isTransparentPixel({ r: 255, g: 0, b: 0, a: 255 })).toBe(false);
  });

  it('converts visible RGBA pixels to Excel ARGB colors', () => {
    expect(rgbaToArgb({ r: 255, g: 0, b: 0, a: 255 })).toBe('FFFF0000');
    expect(rgbaToArgb({ r: 255, g: 255, b: 255, a: 128 })).toBe('80FFFFFF');
  });

  it('maps fully transparent pixels to blank cells', () => {
    expect(pixelToCell({ r: 0, g: 0, b: 0, a: 0 })).toEqual({ kind: 'blank' });
    expect(pixelToCell({ r: 255, g: 0, b: 0, a: 255 })).toEqual({
      kind: 'color',
      argb: 'FFFF0000',
      pixel: { r: 255, g: 0, b: 0, a: 255 }
    });
  });

  it('maps a transparent test image matrix without filling transparent positions', () => {
    const cellMatrix = toPixelCellMatrix(matrix);

    expect(cellMatrix.width).toBe(3);
    expect(cellMatrix.height).toBe(2);
    expect(cellMatrix.cells[1][1]).toEqual({ kind: 'blank' });
    expect(cellMatrix.cells[1][2]).toMatchObject({ kind: 'color', argb: '80FFFFFF' });
  });
});
