export type OutputPathAdapter = {
  pathExists: (path: string) => Promise<boolean>;
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatTimestamp(now: Date): string {
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(
    now.getMinutes()
  )}${pad(now.getSeconds())}`;
}

export function sourceBaseName(sourceFileName: string): string {
  const fileName = sourceFileName.split(/[\\/]/).pop() ?? sourceFileName;
  const extensionIndex = fileName.lastIndexOf('.');
  const baseName = extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName;
  return baseName.trim() || 'image';
}

export function joinPath(directory: string, fileName: string): string {
  const separator = directory.includes('\\') ? '\\' : '/';
  return `${directory.replace(/[\\/]+$/, '')}${separator}${fileName}`;
}

export function createOutputFileName(sourceFileName: string, now = new Date()): string {
  return `${sourceBaseName(sourceFileName)}_${formatTimestamp(now)}.xlsx`;
}

export async function createUniqueOutputPath(
  adapter: OutputPathAdapter,
  outputDirectory: string,
  sourceFileName: string,
  now = new Date()
): Promise<string> {
  const baseName = sourceBaseName(sourceFileName);
  const timestamp = formatTimestamp(now);
  let candidate = joinPath(outputDirectory, `${baseName}_${timestamp}.xlsx`);

  for (let index = 1; await adapter.pathExists(candidate); index += 1) {
    candidate = joinPath(outputDirectory, `${baseName}_${timestamp}_${String(index).padStart(3, '0')}.xlsx`);
  }

  return candidate;
}
