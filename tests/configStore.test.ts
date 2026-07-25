import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CONFIG_PATH,
  DEFAULT_CONVERSION_CONFIG,
  loadConversionConfig,
  saveConversionConfig,
  type ConfigFileAdapter,
  type ConversionConfig
} from '../src/storage/configStore';

const tempRoot = path.resolve(process.cwd(), 'tests', 'output', 'config-store');

function testAdapter(): ConfigFileAdapter {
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

describe('Step 11 config storage', () => {
  it('loads the default config when data/config.json does not exist', async () => {
    await cleanTempRoot();

    await expect(loadConversionConfig(testAdapter())).resolves.toEqual(DEFAULT_CONVERSION_CONFIG);
  });

  it('loads the default config when Tauri reports a missing file', async () => {
    await expect(
      loadConversionConfig({
        readTextFile: async () => {
          throw new Error('The system cannot find the file specified. (os error 2)');
        },
        writeTextFile: async () => {}
      })
    ).resolves.toEqual(DEFAULT_CONVERSION_CONFIG);
  });

  it('saves recent conversion params to data/config.json', async () => {
    await cleanTempRoot();

    const config: ConversionConfig = {
      ...DEFAULT_CONVERSION_CONFIG,
      sizeMode: 'width',
      width: 256,
      paletteMode: 'unlimited',
      paletteColorCount: 32,
      outputDirectory: 'D:\\PixelOutput',
      forceLargeFile: true
    };

    await saveConversionConfig(testAdapter(), config);

    const content = await readFile(path.join(tempRoot, CONFIG_PATH), 'utf8');
    expect(JSON.parse(content)).toEqual(config);
  });

  it('restores saved conversion params on the next load', async () => {
    await cleanTempRoot();

    const adapter = testAdapter();
    const config: ConversionConfig = {
      ...DEFAULT_CONVERSION_CONFIG,
      sizeMode: 'exact',
      width: 64,
      height: 48,
      maxWidth: 512,
      maxHeight: 512,
      cellWidth: 3,
      rowHeight: 18
    };

    await saveConversionConfig(adapter, config);

    await expect(loadConversionConfig(adapter)).resolves.toEqual(config);
  });

  it('fills missing fields from defaults when loading older config files', async () => {
    await cleanTempRoot();

    await testAdapter().writeTextFile(
      CONFIG_PATH,
      JSON.stringify({
        sizeMode: 'original',
        outputDirectory: 'output'
      })
    );

    await expect(loadConversionConfig(testAdapter())).resolves.toEqual({
      ...DEFAULT_CONVERSION_CONFIG,
      sizeMode: 'original',
      outputDirectory: 'output'
    });
  });

  it('backs up and rebuilds damaged config files', async () => {
    await cleanTempRoot();

    const adapter = testAdapter();
    const damagedContent = '{bad json';
    const now = new Date('2026-07-26T01:02:03.000Z');

    await adapter.writeTextFile(CONFIG_PATH, damagedContent);

    await expect(loadConversionConfig(adapter, CONFIG_PATH, now)).resolves.toEqual(DEFAULT_CONVERSION_CONFIG);
    await expect(readFile(path.join(tempRoot, `${CONFIG_PATH}.20260726T010203000Z.bak`), 'utf8')).resolves.toBe(
      damagedContent
    );
    await expect(readFile(path.join(tempRoot, CONFIG_PATH), 'utf8')).resolves.toBe(
      `${JSON.stringify(DEFAULT_CONVERSION_CONFIG, null, 2)}\n`
    );
  });
});
