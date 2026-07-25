import ExcelJS from 'exceljs';
import { type PixelCellMatrix } from '../image/transparentPixels';

export const PIXEL_ART_SHEET_NAME = 'Pixel Art';
export const DEFAULT_CELL_WIDTH = 2.5;
export const DEFAULT_ROW_HEIGHT = 15;

export type PixelWorkbookOptions = {
  sheetName?: string;
  cellWidth?: number;
  rowHeight?: number;
};

function sanitizeSheetName(sheetName: string): string {
  const sanitized = sheetName.replace(/[:\\/?*[\]]/g, '').trim();
  return (sanitized || PIXEL_ART_SHEET_NAME).slice(0, 31).trim();
}

export function createPixelWorkbook(matrix: PixelCellMatrix, options: PixelWorkbookOptions = {}): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Excel Pixel Art Tool';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet(sanitizeSheetName(options.sheetName ?? PIXEL_ART_SHEET_NAME), {
    views: [{ showGridLines: false }]
  });

  const cellWidth = options.cellWidth ?? DEFAULT_CELL_WIDTH;
  const rowHeight = options.rowHeight ?? DEFAULT_ROW_HEIGHT;

  worksheet.columns = Array.from({ length: matrix.width }, () => ({
    width: cellWidth
  }));

  for (let rowIndex = 1; rowIndex <= matrix.height; rowIndex += 1) {
    worksheet.getRow(rowIndex).height = rowHeight;
  }

  matrix.cells.forEach((row, y) => {
    row.forEach((pixelCell, x) => {
      if (pixelCell.kind === 'blank') {
        return;
      }

      const cell = worksheet.getCell(y + 1, x + 1);
      cell.value = '';
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: pixelCell.argb }
      };
    });
  });

  return workbook;
}

export async function createPixelWorkbookBytes(
  matrix: PixelCellMatrix,
  options: PixelWorkbookOptions = {}
): Promise<Uint8Array> {
  const workbook = createPixelWorkbook(matrix, options);
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}
