export type ConversionTaskStatus = 'pending' | 'processing' | 'success' | 'failed' | 'cancelled';

export type ConversionParams = Record<string, unknown>;

export type ImageTask = {
  id: string;
  sourceFileName: string;
  sourcePath: string;
  originalWidth?: number;
  originalHeight?: number;
  targetWidth?: number;
  targetHeight?: number;
  status: ConversionTaskStatus;
  outputPath: string;
  errorMessage: string;
};

export type ImageTaskInput = {
  id: string;
  sourceFileName: string;
  sourcePath: string;
};

export type ConversionResult = {
  outputPath: string;
  originalWidth?: number;
  originalHeight?: number;
  targetWidth?: number;
  targetHeight?: number;
};

export type ConvertTask = (task: ImageTask, params: ConversionParams) => Promise<ConversionResult>;

export type BatchQueueOptions = {
  onTaskUpdate?: (task: ImageTask) => void;
};

function updateTask(task: ImageTask, patch: Partial<ImageTask>, onTaskUpdate?: (task: ImageTask) => void): ImageTask {
  const updated = {
    ...task,
    ...patch
  };

  onTaskUpdate?.(updated);
  return updated;
}

export function createImageTasks(inputs: ImageTaskInput[]): ImageTask[] {
  return inputs.map((input) => ({
    id: input.id,
    sourceFileName: input.sourceFileName,
    sourcePath: input.sourcePath,
    status: 'pending',
    outputPath: '',
    errorMessage: ''
  }));
}

export async function runBatchQueue(
  tasks: ImageTask[],
  params: ConversionParams,
  convertTask: ConvertTask,
  options: BatchQueueOptions = {}
): Promise<ImageTask[]> {
  const results: ImageTask[] = [];

  for (const queuedTask of tasks) {
    if (queuedTask.status === 'cancelled') {
      results.push(queuedTask);
      options.onTaskUpdate?.(queuedTask);
      continue;
    }

    const processingTask = updateTask(queuedTask, { status: 'processing', errorMessage: '' }, options.onTaskUpdate);

    try {
      const result = await convertTask(processingTask, params);
      results.push(
        updateTask(
          processingTask,
          {
            ...result,
            status: 'success',
            errorMessage: ''
          },
          options.onTaskUpdate
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      results.push(
        updateTask(
          processingTask,
          {
            status: 'failed',
            errorMessage: message
          },
          options.onTaskUpdate
        )
      );
    }
  }

  return results;
}
