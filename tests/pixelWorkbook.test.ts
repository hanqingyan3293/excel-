import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CELL_WIDTH,
  DEFAULT_ROW_HEIGHT,
  PIXEL_ART_SHEET_NAME,
  createPixelWorkbookBytes
} from '../src/excel/pixelWorkbook';
import { type PixelCellMatrix } from '../src/image/transparentPixels';

const outputDir = path.resolve(process.cwd(), 'tests', 'output');
const outputFile = path.join(outputDir, 'pixel-workbook-export.xlsx');

const matrix: PixelCellMatrix = {
  width: 3,
  height: 2,
  cells: [
    [
      { kind: 'color', argb: 'FFFF0000', pixel: { r: 255, g: 0, b: 0, a: 255 } },
      { kind: 'color', argb: 'FF00FF00', pixel: { r: 0, g: 255, b: 0, a: 255 } },
      { kind: 'color', argb: 'FF0000FF', pixel: { r: 0, g: 0, b: 255, a: 255 } }
    ],
    [
      { kind: 'color', argb: 'FFFFFF00', pixel: { r: 255, g: 255, b: 0, a: 255 } },
      { kind: 'blank' },
      { kind: 'color', argb: '80FFFFFF', pixel: { r: 255, g: 255, b: 255, a: 128 } }
    ]
  ]
};

describe('Step 7 Excel export', () => {
  it('writes a pixel cell matrix to an xlsx workbook', async () => {
    await mkdir(outputDir, { recursive: true });

    const bytes = await createPixelWorkbookBytes(matrix);
    await writeFile(outputFile, bytes);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await readFile(outputFile));

    const worksheet = workbook.getWorksheet(PIXEL_ART_SHEET_NAME);
    expect(worksheet).toBeDefined();
    expect(worksheet?.columnCount).toBe(3);
    expect(worksheet?.rowCount).toBe(2);

    for (let column = 1; column <= matrix.width; column += 1) {
      expect(worksheet?.getColumn(column).width).toBe(DEFAULT_CELL_WIDTH);
    }

    for (let row = 1; row <= matrix.height; row += 1) {
      expect(worksheet?.getRow(row).height).toBe(DEFAULT_ROW_HEIGHT);
    }

    expect(worksheet?.getCell(1, 1).fill).toMatchObject({
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFF0000' }
    });
    expect(worksheet?.getCell(2, 2).fill).toBeUndefined();
    expect(worksheet?.getCell(2, 3).fill).toMatchObject({
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '80FFFFFF' }
    });
  });

  it('sanitizes custom sheet names to Excel limits', async () => {
    const bytes = await createPixelWorkbookBytes(matrix, {
      sheetName: 'Bad:/\\?*[]Sheet Name That Is Too Long For Excel'
    });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);

    expect(workbook.worksheets).toHaveLength(1);
    expect(workbook.worksheets[0].name).toBe('BadSheet Name That Is Too Long');
  });
});
