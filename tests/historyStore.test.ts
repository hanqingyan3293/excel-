import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendHistoryRecord,
  createHistoryRecord,
  HISTORY_PATH,
  loadHistory,
  saveHistory,
  type HistoryFileAdapter,
  type HistoryRecord
} from '../src/storage/historyStore';

const tempRoot = path.resolve(process.cwd(), 'tests', 'output', 'history-store');

function testAdapter(): HistoryFileAdapter {
  return {
    readTextFile: async (relativePath) => readFile(path.join(tempRoot, relativePath), 'utf8'),
    writeTextFile: async (relativePath, content) => {
      const target = path.join(tempRoot, relativePath);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, content, 'utf8');
    }
  };
}

async function cleanTempRoot() {
  await rm(tempRoot, { recursive: true, force: true });
}

const baseRecord: HistoryRecord = {
  id: 'task-1',
  sourceFileName: 'image.png',
  outputPath: 'output/image_20260726_010203.xlsx',
  params: {
    sizeMode: 'fit',
    maxWidth: 300,
    maxHeight: 300
  },
  status: 'success',
  message: '转换成功',
  createdAt: '2026-07-26T01:02:03.000Z'
};

describe('Step 12 history storage', () => {
  it('loads an empty history when data/history.json does not exist', async () => {
    await cleanTempRoot();

    await expect(loadHistory(testAdapter())).resolves.toEqual([]);
  });

  it('loads an empty history when Tauri reports a missing file', async () => {
    await expect(
      loadHistory({
        readTextFile: async () => {
          throw new Error('The system cannot find the file specified. (os error 2)');
        },
        writeTextFile: async () => {}
      })
    ).resolves.toEqual([]);
  });

  it('saves conversion history records to data/history.json', async () => {
    await cleanTempRoot();

    await saveHistory(testAdapter(), [baseRecord]);

    const content = await readFile(path.join(tempRoot, HISTORY_PATH), 'utf8');
    expect(JSON.parse(content)).toEqual([baseRecord]);
  });

  it('appends a conversion result while preserving existing history', async () => {
    await cleanTempRoot();

    const adapter = testAdapter();
    const failedRecord: HistoryRecord = {
      ...baseRecord,
      id: 'task-2',
      sourceFileName: 'broken.jpg',
      outputPath: '',
      status: 'failed',
      message: 'Unsupported image format.',
      createdAt: '2026-07-26T01:03:04.000Z'
    };

    await saveHistory(adapter, [baseRecord]);

    await expect(appendHistoryRecord(adapter, failedRecord)).resolves.toEqual([baseRecord, failedRecord]);
    await expect(loadHistory(adapter)).resolves.toEqual([baseRecord, failedRecord]);
  });

  it('creates a history record with an ISO 8601 timestamp', () => {
    const record = createHistoryRecord(
      {
        id: 'task-3',
        sourceFileName: 'cancelled.png',
        outputPath: '',
        params: {},
        status: 'cancelled',
        message: '用户取消'
      },
      new Date('2026-07-26T04:05:06.000Z')
    );

    expect(record).toEqual({
      id: 'task-3',
      sourceFileName: 'cancelled.png',
      outputPath: '',
      params: {},
      status: 'cancelled',
      message: '用户取消',
      createdAt: '2026-07-26T04:05:06.000Z'
    });
  });

  it('backs up and rebuilds malformed history files that are not arrays', async () => {
    await cleanTempRoot();

    const adapter = testAdapter();
    const damagedContent = JSON.stringify({ records: [] });
    const now = new Date('2026-07-26T01:02:03.000Z');

    await adapter.writeTextFile(HISTORY_PATH, damagedContent);

    await expect(loadHistory(adapter, HISTORY_PATH, now)).resolves.toEqual([]);
    await expect(readFile(path.join(tempRoot, `${HISTORY_PATH}.20260726T010203000Z.bak`), 'utf8')).resolves.toBe(
      damagedContent
    );
    await expect(readFile(path.join(tempRoot, HISTORY_PATH), 'utf8')).resolves.toBe('[]\n');
  });
});
