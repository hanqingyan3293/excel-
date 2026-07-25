import { describe, expect, it } from 'vitest';
import {
  HIGH_RISK_CELL_COUNT,
  WARNING_CELL_COUNT,
  estimateConversionRisk
} from '../src/core/riskEstimate';
import { EXCEL_MAX_COLUMNS, EXCEL_MAX_ROWS } from '../src/image/sizeMode';

describe('Step 8 conversion risk estimation', () => {
  it('returns normal risk for small target sizes', () => {
    expect(estimateConversionRisk({ width: 128, height: 96 })).toEqual({
      cellCount: 12288,
      targetWidth: 128,
      targetHeight: 96,
      riskLevel: 'normal',
      reasons: [],
      canForce: true
    });
  });

  it('returns warning risk for large but below high-risk target sizes', () => {
    const estimate = estimateConversionRisk({ width: 1000, height: 1000 });

    expect(estimate.riskLevel).toBe('warning');
    expect(estimate.cellCount).toBe(WARNING_CELL_COUNT);
    expect(estimate.canForce).toBe(true);
    expect(estimate.reasons).toContain('输出单元格数量较大，生成和打开可能变慢');
  });

  it('returns dangerous risk at the 8192x8192 threshold', () => {
    const estimate = estimateConversionRisk({ width: 8192, height: 8192 });

    expect(estimate.riskLevel).toBe('dangerous');
    expect(estimate.cellCount).toBe(HIGH_RISK_CELL_COUNT);
    expect(estimate.canForce).toBe(true);
    expect(estimate.reasons[0]).toContain('8192x8192 高风险阈值');
  });

  it('blocks target widths beyond the Excel column hard limit', () => {
    const estimate = estimateConversionRisk({ width: EXCEL_MAX_COLUMNS + 1, height: 10 });

    expect(estimate.riskLevel).toBe('blocked');
    expect(estimate.canForce).toBe(false);
    expect(estimate.reasons).toContain(`目标宽度超过 Excel 最大列数 ${EXCEL_MAX_COLUMNS}`);
  });

  it('blocks target heights beyond the Excel row hard limit', () => {
    const estimate = estimateConversionRisk({ width: 10, height: EXCEL_MAX_ROWS + 1 });

    expect(estimate.riskLevel).toBe('blocked');
    expect(estimate.canForce).toBe(false);
    expect(estimate.reasons).toContain(`目标高度超过 Excel 最大行数 ${EXCEL_MAX_ROWS}`);
  });

  it('prioritizes blocked over performance risk', () => {
    const estimate = estimateConversionRisk({ width: EXCEL_MAX_COLUMNS + 1, height: EXCEL_MAX_ROWS + 1 });

    expect(estimate.riskLevel).toBe('blocked');
    expect(estimate.canForce).toBe(false);
    expect(estimate.reasons).toHaveLength(2);
  });
});
