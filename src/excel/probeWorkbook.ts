import ExcelJS from 'exceljs';

export const PROBE_SIZE = 8;
export const PROBE_SHEET_NAME = 'Pixel Art';
export const PROBE_CELL_WIDTH = 2.5;
export const PROBE_ROW_HEIGHT = 15;

export type ProbeCell = {
  row: number;
  column: number;
  argb: string;
};

export function buildProbeCells(): ProbeCell[] {
  const colors = [
    'FFFF0000',
    'FFFF9900',
    'FFFFFF00',
    'FF00AA00',
    'FF00AEEF',
    'FF0047AB',
    'FF7A00CC',
    'FFFF66CC'
  ];

  const cells: ProbeCell[] = [];

  for (let row = 1; row <= PROBE_SIZE; row += 1) {
    for (let column = 1; column <= PROBE_SIZE; column += 1) {
      cells.push({
        row,
        column,
        argb: colors[(row + column - 2) % colors.length]
      });
    }
  }

  return cells;
}

export function createProbeWorkbook(): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Excel Pixel Art Tool';
  workbook.created = new Date('2026-07-26T00:00:00.000Z');

  const worksheet = workbook.addWorksheet(PROBE_SHEET_NAME, {
    views: [{ showGridLines: false }]
  });

  worksheet.columns = Array.from({ length: PROBE_SIZE }, () => ({
    width: PROBE_CELL_WIDTH
  }));

  for (let row = 1; row <= PROBE_SIZE; row += 1) {
    worksheet.getRow(row).height = PROBE_ROW_HEIGHT;
  }

  for (const cellSpec of buildProbeCells()) {
    const cell = worksheet.getCell(cellSpec.row, cellSpec.column);
    cell.value = '';
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: cellSpec.argb }
    };
  }

  return workbook;
}

export async function createProbeWorkbookBytes(): Promise<Uint8Array> {
  const workbook = createProbeWorkbook();
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

