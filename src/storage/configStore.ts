import { type PaletteColorCount } from '../image/palette';
import { type SizeMode } from '../image/sizeMode';

export const CONFIG_PATH = 'data/config.json';

export type ConversionConfig = {
  sizeMode: SizeMode;
  width: number;
  height: number;
  maxWidth: number;
  maxHeight: number;
  paletteMode: 'unlimited' | 'limited';
  paletteColorCount: PaletteColorCount;
  transparentMode: 'blank';
  cellWidth: number;
  rowHeight: number;
  outputDirectory: string;
  forceLargeFile: boolean;
};

export type ConfigFileAdapter = {
  readTextFile: (path: string) => Promise<string>;
  writeTextFile: (path: string, content: string) => Promise<void>;
};

export const DEFAULT_CONVERSION_CONFIG: ConversionConfig = {
  sizeMode: 'fit',
  width: 128,
  height: 128,
  maxWidth: 300,
  maxHeight: 300,
  paletteMode: 'limited',
  paletteColorCount: 16,
  transparentMode: 'blank',
  cellWidth: 2.5,
  rowHeight: 15,
  outputDirectory: 'output',
  forceLargeFile: false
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

function normalizeConfig(value: unknown): ConversionConfig {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid config file.');
  }

  return {
    ...DEFAULT_CONVERSION_CONFIG,
    ...(value as Partial<ConversionConfig>)
  };
}

function createBackupPath(path: string, now: Date): string {
  return `${path}.${now.toISOString().replace(/[-:.]/g, '')}.bak`;
}

export async function loadConversionConfig(
  adapter: ConfigFileAdapter,
  path = CONFIG_PATH,
  now = new Date()
): Promise<ConversionConfig> {
  try {
    const content = await adapter.readTextFile(path);
    return normalizeConfig(JSON.parse(content));
  } catch (error) {
    if (isMissingFileError(error)) {
      return DEFAULT_CONVERSION_CONFIG;
    }

    const damagedContent = await adapter.readTextFile(path);
    await adapter.writeTextFile(createBackupPath(path, now), damagedContent);
    await saveConversionConfig(adapter, DEFAULT_CONVERSION_CONFIG, path);
    return DEFAULT_CONVERSION_CONFIG;
  }
}

export async function saveConversionConfig(
  adapter: Pick<ConfigFileAdapter, 'writeTextFile'>,
  config: ConversionConfig,
  path = CONFIG_PATH
): Promise<void> {
  await adapter.writeTextFile(path, `${JSON.stringify(config, null, 2)}\n`);
}
