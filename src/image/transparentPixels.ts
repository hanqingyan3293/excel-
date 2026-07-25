import { type PixelMatrix, type RgbaPixel } from './pixelMatrix';

export type PixelCell =
  | {
      kind: 'color';
      argb: string;
      pixel: RgbaPixel;
    }
  | {
      kind: 'blank';
    };

export type PixelCellMatrix = {
  width: number;
  height: number;
  cells: PixelCell[][];
};

function toHexByte(value: number): string {
  return value.toString(16).padStart(2, '0').toUpperCase();
}

export function isTransparentPixel(pixel: RgbaPixel): boolean {
  return pixel.a === 0;
}

export function rgbaToArgb(pixel: RgbaPixel): string {
  return `${toHexByte(pixel.a)}${toHexByte(pixel.r)}${toHexByte(pixel.g)}${toHexByte(pixel.b)}`;
}

export function pixelToCell(pixel: RgbaPixel): PixelCell {
  if (isTransparentPixel(pixel)) {
    return { kind: 'blank' };
  }

  return {
    kind: 'color',
    argb: rgbaToArgb(pixel),
    pixel
  };
}

export function toPixelCellMatrix(matrix: PixelMatrix): PixelCellMatrix {
  return {
    width: matrix.width,
    height: matrix.height,
    cells: matrix.pixels.map((row) => row.map(pixelToCell))
  };
}
