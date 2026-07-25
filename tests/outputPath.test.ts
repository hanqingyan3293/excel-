import { describe, expect, it } from 'vitest';
import { createOutputFileName, createUniqueOutputPath, formatTimestamp, joinPath, sourceBaseName } from '../src/core/outputPath';

describe('integration output path helpers', () => {
  it('formats timestamps for default output file names', () => {
    expect(formatTimestamp(new Date('2026-07-26T01:02:03'))).toBe('20260726_010203');
    expect(createOutputFileName('photo.png', new Date('2026-07-26T01:02:03'))).toBe('photo_20260726_010203.xlsx');
  });

  it('keeps Windows path separators when joining output paths', () => {
    expect(joinPath('D:\\PixelOutput\\', 'image.xlsx')).toBe('D:\\PixelOutput\\image.xlsx');
  });

  it('falls back to a stable base name', () => {
    expect(sourceBaseName('')).toBe('image');
    expect(sourceBaseName('D:\\Images\\avatar.large.png')).toBe('avatar.large');
  });

  it('appends a sequence number instead of overwriting existing files', async () => {
    const existingPaths = new Set(['output/image_20260726_010203.xlsx', 'output/image_20260726_010203_001.xlsx']);

    await expect(
      createUniqueOutputPath(
        {
          pathExists: async (path) => existingPaths.has(path)
        },
        'output',
        'image.png',
        new Date('2026-07-26T01:02:03')
      )
    ).resolves.toBe('output/image_20260726_010203_002.xlsx');
  });
});
