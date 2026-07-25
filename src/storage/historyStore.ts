import { type ConversionParams, type ConversionTaskStatus } from '../core/batchQueue';

export const HISTORY_PATH = 'data/history.json';

export type HistoryRecordStatus = Extract<ConversionTaskStatus, 'success' | 'failed' | 'cancelled'>;

export type HistoryRecord = {
  id: string;
  sourceFileName: string;
  outputPath: string;
  params: ConversionParams;
  status: HistoryRecordStatus;
  message: string;
  createdAt: string;
};

export type HistoryRecordInput = Omit<HistoryRecord, 'createdAt'>;

export type HistoryFileAdapter = {
  readTextFile: (path: string) => Promise<string>;
  writeTextFile: (path: string, content: string) => Promise<void>;
};

function isMissingFileError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('ENOENT') ||
    message.includes('not found') ||
    message.includes('cannot find') ||
    message.includes('os error 2') ||
    message.includes('找不到')
  );
}

function normalizeHistory(value: unknown): HistoryRecord[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid history file.');
  }

  return value as HistoryRecord[];
}

function createBackupPath(path: string, now: Date): string {
  return `${path}.${now.toISOString().replace(/[-:.]/g, '')}.bak`;
}

export function createHistoryRecord(input: HistoryRecordInput, now = new Date()): HistoryRecord {
  return {
    ...input,
    createdAt: now.toISOString()
  };
}

export async function loadHistory(
  adapter: HistoryFileAdapter,
  path = HISTORY_PATH,
  now = new Date()
): Promise<HistoryRecord[]> {
  try {
    const content = await adapter.readTextFile(path);
    return normalizeHistory(JSON.parse(content));
  } catch (error) {
    if (isMissingFileError(error)) {
      return [];
    }

    const damagedContent = await adapter.readTextFile(path);
    await adapter.writeTextFile(createBackupPath(path, now), damagedContent);
    await saveHistory(adapter, [], path);
    return [];
  }
}

export async function saveHistory(
  adapter: Pick<HistoryFileAdapter, 'writeTextFile'>,
  records: HistoryRecord[],
  path = HISTORY_PATH
): Promise<void> {
  await adapter.writeTextFile(path, `${JSON.stringify(records, null, 2)}\n`);
}

export async function appendHistoryRecord(
  adapter: HistoryFileAdapter,
  record: HistoryRecord,
  path = HISTORY_PATH
): Promise<HistoryRecord[]> {
  const records = await loadHistory(adapter, path);
  const updatedRecords = [...records, record];

  await saveHistory(adapter, updatedRecords, path);
  return updatedRecords;
}
