import { EXCEL_MAX_COLUMNS, EXCEL_MAX_ROWS, type TargetSize } from '../image/sizeMode';

export const HIGH_RISK_WIDTH = 8192;
export const HIGH_RISK_HEIGHT = 8192;
export const HIGH_RISK_CELL_COUNT = HIGH_RISK_WIDTH * HIGH_RISK_HEIGHT;
export const WARNING_CELL_COUNT = 1_000_000;

export type RiskLevel = 'normal' | 'warning' | 'dangerous' | 'blocked';

export type RiskEstimate = {
  cellCount: number;
  targetWidth: number;
  targetHeight: number;
  riskLevel: RiskLevel;
  reasons: string[];
  canForce: boolean;
};

export function estimateConversionRisk(size: TargetSize): RiskEstimate {
  const cellCount = size.width * size.height;
  const reasons: string[] = [];

  if (size.width > EXCEL_MAX_COLUMNS) {
    reasons.push(`目标宽度超过 Excel 最大列数 ${EXCEL_MAX_COLUMNS}`);
  }

  if (size.height > EXCEL_MAX_ROWS) {
    reasons.push(`目标高度超过 Excel 最大行数 ${EXCEL_MAX_ROWS}`);
  }

  if (reasons.length > 0) {
    return {
      cellCount,
      targetWidth: size.width,
      targetHeight: size.height,
      riskLevel: 'blocked',
      reasons,
      canForce: false
    };
  }

  if (cellCount >= HIGH_RISK_CELL_COUNT) {
    return {
      cellCount,
      targetWidth: size.width,
      targetHeight: size.height,
      riskLevel: 'dangerous',
      reasons: ['达到或超过 8192x8192 高风险阈值，可能耗时很久、文件极大、Excel 打开卡顿或失败'],
      canForce: true
    };
  }

  if (cellCount >= WARNING_CELL_COUNT) {
    return {
      cellCount,
      targetWidth: size.width,
      targetHeight: size.height,
      riskLevel: 'warning',
      reasons: ['输出单元格数量较大，生成和打开可能变慢'],
      canForce: true
    };
  }

  return {
    cellCount,
    targetWidth: size.width,
    targetHeight: size.height,
    riskLevel: 'normal',
    reasons: [],
    canForce: true
  };
}
