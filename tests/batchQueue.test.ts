import { describe, expect, it } from 'vitest';
import { createImageTasks, runBatchQueue, type ConversionParams } from '../src/core/batchQueue';

const params: ConversionParams = {
  sizeMode: 'width',
  width: 128,
  outputDirectory: 'output'
};

describe('Step 9 batch queue', () => {
  it('creates pending image tasks from selected files', () => {
    expect(
      createImageTasks([
        { id: 'task-1', sourceFileName: 'a.png', sourcePath: 'C:\\Images\\a.png' },
        { id: 'task-2', sourceFileName: 'b.jpg', sourcePath: 'C:\\Images\\b.jpg' }
      ])
    ).toEqual([
      {
        id: 'task-1',
        sourceFileName: 'a.png',
        sourcePath: 'C:\\Images\\a.png',
        status: 'pending',
        outputPath: '',
        errorMessage: ''
      },
      {
        id: 'task-2',
        sourceFileName: 'b.jpg',
        sourcePath: 'C:\\Images\\b.jpg',
        status: 'pending',
        outputPath: '',
        errorMessage: ''
      }
    ]);
  });

  it('runs tasks serially with shared conversion params', async () => {
    const calls: string[] = [];
    const tasks = createImageTasks([
      { id: 'task-1', sourceFileName: 'a.png', sourcePath: 'C:\\Images\\a.png' },
      { id: 'task-2', sourceFileName: 'b.jpg', sourcePath: 'C:\\Images\\b.jpg' }
    ]);

    const results = await runBatchQueue(tasks, params, async (task, receivedParams) => {
      calls.push(task.id);
      expect(receivedParams).toBe(params);

      return {
        outputPath: `output/${task.sourceFileName}.xlsx`,
        originalWidth: 200,
        originalHeight: 100,
        targetWidth: receivedParams.width as number,
        targetHeight: 64
      };
    });

    expect(calls).toEqual(['task-1', 'task-2']);
    expect(results).toMatchObject([
      {
        id: 'task-1',
        status: 'success',
        outputPath: 'output/a.png.xlsx',
        originalWidth: 200,
        originalHeight: 100,
        targetWidth: 128,
        targetHeight: 64,
        errorMessage: ''
      },
      {
        id: 'task-2',
        status: 'success',
        outputPath: 'output/b.jpg.xlsx',
        originalWidth: 200,
        originalHeight: 100,
        targetWidth: 128,
        targetHeight: 64,
        errorMessage: ''
      }
    ]);
  });

  it('keeps later tasks running after one task fails', async () => {
    const tasks = createImageTasks([
      { id: 'task-1', sourceFileName: 'a.png', sourcePath: 'C:\\Images\\a.png' },
      { id: 'task-2', sourceFileName: 'b.jpg', sourcePath: 'C:\\Images\\b.jpg' }
    ]);

    const results = await runBatchQueue(tasks, params, async (task) => {
      if (task.id === 'task-1') {
        throw new Error('decode failed');
      }

      return {
        outputPath: 'output/b.xlsx'
      };
    });

    expect(results).toMatchObject([
      {
        id: 'task-1',
        status: 'failed',
        outputPath: '',
        errorMessage: 'decode failed'
      },
      {
        id: 'task-2',
        status: 'success',
        outputPath: 'output/b.xlsx',
        errorMessage: ''
      }
    ]);
  });

  it('emits independent task status updates', async () => {
    const updates: string[] = [];
    const tasks = createImageTasks([{ id: 'task-1', sourceFileName: 'a.png', sourcePath: 'C:\\Images\\a.png' }]);

    await runBatchQueue(
      tasks,
      params,
      async (task) => ({
        outputPath: `output/${task.id}.xlsx`
      }),
      {
        onTaskUpdate: (task) => updates.push(`${task.id}:${task.status}`)
      }
    );

    expect(updates).toEqual(['task-1:processing', 'task-1:success']);
  });

  it('preserves cancelled tasks without conversion', async () => {
    const tasks = createImageTasks([{ id: 'task-1', sourceFileName: 'a.png', sourcePath: 'C:\\Images\\a.png' }]);
    tasks[0].status = 'cancelled';

    const results = await runBatchQueue(tasks, params, async () => {
      throw new Error('cancelled tasks should not run');
    });

    expect(results).toEqual(tasks);
  });
});
