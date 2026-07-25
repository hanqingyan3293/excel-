import { type PixelMatrix, type RgbaPixel } from './pixelMatrix';
import { isTransparentPixel } from './transparentPixels';

export type PaletteMode = 'unlimited' | 'limited';
export type PaletteColorCount = 8 | 16 | 32 | 64;

export type PaletteParams =
  | {
      paletteMode: 'unlimited';
    }
  | {
      paletteMode: 'limited';
      paletteColorCount: PaletteColorCount;
    };

function colorKey(pixel: RgbaPixel): string {
  return `${pixel.r},${pixel.g},${pixel.b},${pixel.a}`;
}

function parseColorKey(key: string): RgbaPixel {
  const [r, g, b, a] = key.split(',').map(Number);
  return { r, g, b, a };
}

function colorDistance(a: RgbaPixel, b: RgbaPixel): number {
  return (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2;
}

function buildFrequencyPalette(matrix: PixelMatrix, colorCount: PaletteColorCount): RgbaPixel[] {
  const frequency = new Map<string, number>();

  for (const row of matrix.pixels) {
    for (const pixel of row) {
      if (isTransparentPixel(pixel)) {
        continue;
      }

      const key = colorKey(pixel);
      frequency.set(key, (frequency.get(key) ?? 0) + 1);
    }
  }

  return [...frequency.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, colorCount)
    .map(([key]) => parseColorKey(key));
}

function nearestPaletteColor(pixel: RgbaPixel, palette: RgbaPixel[]): RgbaPixel {
  let nearest = palette[0];
  let nearestDistance = colorDistance(pixel, nearest);

  for (let index = 1; index < palette.length; index += 1) {
    const candidate = palette[index];
    const distance = colorDistance(pixel, candidate);

    if (distance < nearestDistance) {
      nearest = candidate;
      nearestDistance = distance;
    }
  }

  return {
    ...nearest,
    a: pixel.a
  };
}

export function countVisibleColors(matrix: PixelMatrix): number {
  const colors = new Set<string>();

  for (const row of matrix.pixels) {
    for (const pixel of row) {
      if (!isTransparentPixel(pixel)) {
        colors.add(colorKey(pixel));
      }
    }
  }

  return colors.size;
}

export function applyPalette(matrix: PixelMatrix, params: PaletteParams): PixelMatrix {
  if (params.paletteMode === 'unlimited') {
    return matrix;
  }

  const palette = buildFrequencyPalette(matrix, params.paletteColorCount);
  if (palette.length <= params.paletteColorCount && palette.length === countVisibleColors(matrix)) {
    return matrix;
  }

  return {
    width: matrix.width,
    height: matrix.height,
    pixels: matrix.pixels.map((row) =>
      row.map((pixel) => {
        if (isTransparentPixel(pixel) || palette.length === 0) {
          return pixel;
        }

        return nearestPaletteColor(pixel, palette);
      })
    )
  };
}
