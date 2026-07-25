import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import {
  PROBE_CELL_WIDTH,
  PROBE_ROW_HEIGHT,
  PROBE_SHEET_NAME,
  PROBE_SIZE,
  buildProbeCells,
  createProbeWorkbookBytes
} from '../src/excel/probeWorkbook';

const outputDir = path.resolve(process.cwd(), 'tests', 'output');
const outputFile = path.join(outputDir, 'exceljs-style-probe.xlsx');

describe('Step 3 ExcelJS style probe', () => {
  it('writes and reads an 8x8 styled xlsx file', async () => {
    await mkdir(outputDir, { recursive: true });

    const bytes = await createProbeWorkbookBytes();
    await writeFile(outputFile, bytes);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await readFile(outputFile));

    const worksheet = workbook.getWorksheet(PROBE_SHEET_NAME);
    expect(worksheet).toBeDefined();
    expect(worksheet?.columnCount).toBe(PROBE_SIZE);
    expect(worksheet?.rowCount).toBe(PROBE_SIZE);

    for (let column = 1; column <= PROBE_SIZE; column += 1) {
      expect(worksheet?.getColumn(column).width).toBe(PROBE_CELL_WIDTH);
    }

    for (let row = 1; row <= PROBE_SIZE; row += 1) {
      expect(worksheet?.getRow(row).height).toBe(PROBE_ROW_HEIGHT);
    }

    for (const cellSpec of buildProbeCells()) {
      const fill = worksheet?.getCell(cellSpec.row, cellSpec.column).fill;
      expect(fill).toMatchObject({
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: cellSpec.argb }
      });
    }
  });
});

