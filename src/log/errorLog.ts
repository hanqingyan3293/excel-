import { type ConversionParams } from '../core/batchQueue';

export const FAILURE_LOG_PATH_PREFIX = 'logs/conversion-failures';

export type ErrorLogAdapter = {
  readTextFile: (path: string) => Promise<string>;
  writeTextFile: (path: string, content: string) => Promise<void>;
};

export type ConversionFailureLogInput = {
  taskId: string;
  sourceFileName: string;
  sourcePath: string;
  outputPath: string;
  params: ConversionParams;
  message: string;
};

export type ConversionFailureLogEntry = ConversionFailureLogInput & {
  createdAt: string;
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

function createFailureLogPath(now: Date): string {
  return `${FAILURE_LOG_PATH_PREFIX}-${now.toISOString().slice(0, 10).replace(/-/g, '')}.log`;
}

export function createConversionFailureLogEntry(
  input: ConversionFailureLogInput,
  now = new Date()
): ConversionFailureLogEntry {
  return {
    ...input,
    createdAt: now.toISOString()
  };
}

export async function writeConversionFailureLog(
  adapter: ErrorLogAdapter,
  entry: ConversionFailureLogEntry,
  path = createFailureLogPath(new Date(entry.createdAt))
): Promise<void> {
  let existingContent = '';

  try {
    existingContent = await adapter.readTextFile(path);
  } catch (error) {
    if (!isMissingFileError(error)) {
      throw error;
    }
  }

  await adapter.writeTextFile(path, `${existingContent}${JSON.stringify(entry)}\n`);
}
