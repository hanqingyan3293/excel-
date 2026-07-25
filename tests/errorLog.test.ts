import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createConversionFailureLogEntry,
  writeConversionFailureLog,
  type ErrorLogAdapter
} from '../src/log/errorLog';

const tempRoot = path.resolve(process.cwd(), 'tests', 'output', 'error-log');

function testAdapter(): ErrorLogAdapter {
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

describe('Step 13 error log', () => {
  it('writes conversion failures to logs as JSON lines', async () => {
    await cleanTempRoot();

    const now = new Date('2026-07-26T01:02:03.000Z');
    const entry = createConversionFailureLogEntry(
      {
        taskId: 'task-1',
        sourceFileName: 'broken.png',
        sourcePath: 'D:\\Images\\broken.png',
        outputPath: '',
        params: {
          sizeMode: 'fit',
          maxWidth: 300,
          maxHeight: 300
        },
        message: 'Unsupported image format.'
      },
      now
    );

    await writeConversionFailureLog(testAdapter(), entry);

    const content = await readFile(path.join(tempRoot, 'logs', 'conversion-failures-20260726.log'), 'utf8');
    expect(content).toBe(`${JSON.stringify(entry)}\n`);
  });

  it('creates the first daily log when Tauri reports a missing file', async () => {
    let writtenContent = '';
    const entry = createConversionFailureLogEntry(
      {
        taskId: 'task-1',
        sourceFileName: 'broken.png',
        sourcePath: 'D:\\Images\\broken.png',
        outputPath: '',
        params: {},
        message: 'Unsupported image format.'
      },
      new Date('2026-07-26T01:02:03.000Z')
    );

    await writeConversionFailureLog(
      {
        readTextFile: async () => {
          throw new Error('The system cannot find the file specified. (os error 2)');
        },
        writeTextFile: async (_path, content) => {
          writtenContent = content;
        }
      },
      entry
    );

    expect(writtenContent).toBe(`${JSON.stringify(entry)}\n`);
  });

  it('appends later failures to the same daily log file', async () => {
    await cleanTempRoot();

    const first = createConversionFailureLogEntry(
      {
        taskId: 'task-1',
        sourceFileName: 'first.png',
        sourcePath: 'D:\\Images\\first.png',
        outputPath: '',
        params: {},
        message: 'First failure.'
      },
      new Date('2026-07-26T01:02:03.000Z')
    );
    const second = createConversionFailureLogEntry(
      {
        taskId: 'task-2',
        sourceFileName: 'second.jpg',
        sourcePath: 'D:\\Images\\second.jpg',
        outputPath: '',
        params: {},
        message: 'Second failure.'
      },
      new Date('2026-07-26T02:03:04.000Z')
    );

    const adapter = testAdapter();
    await writeConversionFailureLog(adapter, first);
    await writeConversionFailureLog(adapter, second);

    const lines = (await readFile(path.join(tempRoot, 'logs', 'conversion-failures-20260726.log'), 'utf8'))
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));

    expect(lines).toEqual([first, second]);
  });
});
