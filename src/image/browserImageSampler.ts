import { type PixelMatrix, type RgbaPixel } from './pixelMatrix';

function detectMimeType(bytes: Uint8Array, fileName: string): string {
  const lowerName = fileName.toLowerCase();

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
    return 'image/png';
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  if (lowerName.endsWith('.png')) {
    return 'image/png';
  }

  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
    return 'image/jpeg';
  }

  throw new Error('Unsupported image format. Please use PNG or JPG.');
}

async function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);

  try {
    const image = new Image();
    image.decoding = 'sync';

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Unable to decode image.'));
      image.src = url;
    });

    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function pixelsFromCanvas(canvas: HTMLCanvasElement, width: number, height: number): PixelMatrix {
  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context) {
    throw new Error('Unable to read image pixels from canvas.');
  }

  const data = context.getImageData(0, 0, width, height).data;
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

  return { width, height, pixels };
}

export async function sampleImageBytesInBrowser(bytes: Uint8Array, fileName: string): Promise<PixelMatrix> {
  const arrayBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(arrayBuffer).set(bytes);

  const blob = new Blob([arrayBuffer], { type: detectMimeType(bytes, fileName) });
  const canvas = document.createElement('canvas');

  if ('createImageBitmap' in window) {
    const bitmap = await createImageBitmap(blob);
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
    bitmap.close();
    return pixelsFromCanvas(canvas, canvas.width, canvas.height);
  }

  const image = await loadImageElement(blob);
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d')?.drawImage(image, 0, 0);
  return pixelsFromCanvas(canvas, canvas.width, canvas.height);
}
