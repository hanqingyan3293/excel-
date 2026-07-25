import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

export type ImageFormat = 'png' | 'jpg';

export type RgbaPixel = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export type PixelMatrix = {
  width: number;
  height: number;
  pixels: RgbaPixel[][];
};

export type SampleImageOptions = {
  format?: ImageFormat;
  fileName?: string;
};

function detectImageFormat(bytes: Uint8Array, fileName?: string): ImageFormat {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }

  const lowerName = fileName?.toLowerCase() ?? '';
  if (lowerName.endsWith('.png')) {
    return 'png';
  }
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
    return 'jpg';
  }

  throw new Error('Unsupported image format. Please use PNG or JPG.');
}

function rgbaRows(width: number, height: number, data: Uint8Array): RgbaPixel[][] {
  const pixels: RgbaPixel[][] = [];

  for (let y = 0; y < height; y += 1) {
    const row: RgbaPixel[] = [];

    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      row.push({
        r: data[offset],
        g: data[offset + 1],
        b: data[offset + 2],
        a: data[offset + 3]
      });
    }

    pixels.push(row);
  }

  return pixels;
}

function decodePng(bytes: Uint8Array): PixelMatrix {
  const image = PNG.sync.read(Buffer.from(bytes));
  return {
    width: image.width,
    height: image.height,
    pixels: rgbaRows(image.width, image.height, image.data)
  };
}

function decodeJpeg(bytes: Uint8Array): PixelMatrix {
  const image = jpeg.decode(bytes, {
    useTArray: true,
    formatAsRGBA: true
  });

  return {
    width: image.width,
    height: image.height,
    pixels: rgbaRows(image.width, image.height, image.data)
  };
}

export function sampleImageBytes(bytes: Uint8Array, options: SampleImageOptions = {}): PixelMatrix {
  const format = options.format ?? detectImageFormat(bytes, options.fileName);

  if (format === 'png') {
    return decodePng(bytes);
  }

  return decodeJpeg(bytes);
}

export function getPixel(matrix: PixelMatrix, x: number, y: number): RgbaPixel {
  if (x < 0 || x >= matrix.width || y < 0 || y >= matrix.height) {
    throw new Error(`Pixel coordinate out of bounds: ${x},${y}`);
  }

  return matrix.pixels[y][x];
}
