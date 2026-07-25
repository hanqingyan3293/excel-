import { type PixelMatrix } from './pixelMatrix';

export const EXCEL_MAX_COLUMNS = 16384;
export const EXCEL_MAX_ROWS = 1048576;

export type SizeMode = 'width' | 'exact' | 'fit' | 'original';

export type SizeModeParams =
  | {
      sizeMode: 'width';
      width: number;
    }
  | {
      sizeMode: 'exact';
      width: number;
      height: number;
    }
  | {
      sizeMode: 'fit';
      maxWidth: number;
      maxHeight: number;
    }
  | {
      sizeMode: 'original';
    };

export type TargetSize = {
  width: number;
  height: number;
};

function assertPositiveInteger(value: number, name: string) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
}

function assertSourceSize(source: TargetSize) {
  assertPositiveInteger(source.width, 'source width');
  assertPositiveInteger(source.height, 'source height');
}

export function assertWithinExcelLimits(size: TargetSize) {
  if (size.width > EXCEL_MAX_COLUMNS) {
    throw new Error(`Target width exceeds Excel column limit: ${EXCEL_MAX_COLUMNS}.`);
  }

  if (size.height > EXCEL_MAX_ROWS) {
    throw new Error(`Target height exceeds Excel row limit: ${EXCEL_MAX_ROWS}.`);
  }
}

export function calculateTargetSize(source: TargetSize, params: SizeModeParams): TargetSize {
  assertSourceSize(source);

  let size: TargetSize;

  if (params.sizeMode === 'width') {
    assertPositiveInteger(params.width, 'width');
    size = {
      width: params.width,
      height: Math.max(1, Math.round((source.height * params.width) / source.width))
    };
  } else if (params.sizeMode === 'exact') {
    assertPositiveInteger(params.width, 'width');
    assertPositiveInteger(params.height, 'height');
    size = {
      width: params.width,
      height: params.height
    };
  } else if (params.sizeMode === 'fit') {
    assertPositiveInteger(params.maxWidth, 'maxWidth');
    assertPositiveInteger(params.maxHeight, 'maxHeight');

    const scale = Math.min(1, params.maxWidth / source.width, params.maxHeight / source.height);
    size = {
      width: Math.max(1, Math.round(source.width * scale)),
      height: Math.max(1, Math.round(source.height * scale))
    };
  } else {
    size = {
      width: source.width,
      height: source.height
    };
  }

  assertWithinExcelLimits(size);
  return size;
}

export function resizePixelMatrix(source: PixelMatrix, target: TargetSize): PixelMatrix {
  assertSourceSize(source);
  assertPositiveInteger(target.width, 'target width');
  assertPositiveInteger(target.height, 'target height');
  assertWithinExcelLimits(target);

  const pixels = Array.from({ length: target.height }, (_, y) =>
    Array.from({ length: target.width }, (_, x) => {
      const sourceX = Math.min(source.width - 1, Math.floor((x * source.width) / target.width));
      const sourceY = Math.min(source.height - 1, Math.floor((y * source.height) / target.height));
      return source.pixels[sourceY][sourceX];
    })
  );

  return {
    width: target.width,
    height: target.height,
    pixels
  };
}

export function applySizeMode(source: PixelMatrix, params: SizeModeParams): PixelMatrix {
  return resizePixelMatrix(source, calculateTargetSize(source, params));
}
