import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { useEffect, useMemo, useState } from 'react';
import { createImageTasks, type ImageTask } from './core/batchQueue';
import { createUniqueOutputPath, joinPath } from './core/outputPath';
import { estimateConversionRisk } from './core/riskEstimate';
import { createPixelWorkbookBytes } from './excel/pixelWorkbook';
import { sampleImageBytesInBrowser } from './image/browserImageSampler';
import { applyPalette } from './image/palette';
import { applySizeMode, calculateTargetSize, type SizeModeParams } from './image/sizeMode';
import { toPixelCellMatrix } from './image/transparentPixels';
import {
  DEFAULT_CONVERSION_CONFIG,
  loadConversionConfig,
  saveConversionConfig,
  type ConfigFileAdapter,
  type ConversionConfig
} from './storage/configStore';
import {
  appendHistoryRecord,
  createHistoryRecord,
  loadHistory,
  type HistoryFileAdapter,
  type HistoryRecord
} from './storage/historyStore';
import { createConversionFailureLogEntry, writeConversionFailureLog, type ErrorLogAdapter } from './log/errorLog';

type PortablePaths = {
  root: string;
  data: string;
  logs: string;
  output: string;
};

const portableTextAdapter: ConfigFileAdapter & HistoryFileAdapter & ErrorLogAdapter = {
  readTextFile: (path) => invoke<string>('read_portable_text_file', { relativePath: path }),
  writeTextFile: (path, content) => invoke<void>('write_portable_text_file', { relativePath: path, content })
};

function configToSizeParams(config: ConversionConfig): SizeModeParams {
  if (config.sizeMode === 'width') {
    return { sizeMode: 'width', width: config.width };
  }

  if (config.sizeMode === 'exact') {
    return { sizeMode: 'exact', width: config.width, height: config.height };
  }

  if (config.sizeMode === 'fit') {
    return { sizeMode: 'fit', maxWidth: config.maxWidth, maxHeight: config.maxHeight };
  }

  return { sizeMode: 'original' };
}

function imagePathToTask(path: string, index: number): ImageTask {
  const sourceFileName = path.split(/[\\/]/).pop() ?? `image-${index + 1}`;

  return {
    id: `${Date.now()}-${index}`,
    sourceFileName,
    sourcePath: path,
    status: 'pending',
    outputPath: '',
    errorMessage: ''
  };
}

function statusLabel(status: ImageTask['status']): string {
  const labels: Record<ImageTask['status'], string> = {
    pending: '等待',
    processing: '处理中',
    success: '成功',
    failed: '失败',
    cancelled: '已取消'
  };

  return labels[status];
}

export default function App() {
  const [portablePaths, setPortablePaths] = useState<PortablePaths | null>(null);
  const [config, setConfig] = useState<ConversionConfig>(DEFAULT_CONVERSION_CONFIG);
  const [tasks, setTasks] = useState<ImageTask[]>([]);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [message, setMessage] = useState('');

  const outputDirectory = useMemo(() => {
    if (!portablePaths) {
      return config.outputDirectory;
    }

    if (config.outputDirectory === 'output') {
      return joinPath(portablePaths.root, 'output');
    }

    return config.outputDirectory;
  }, [config.outputDirectory, portablePaths]);

  useEffect(() => {
    async function loadInitialState() {
      try {
        const paths = await invoke<PortablePaths>('get_portable_paths');
        setPortablePaths(paths);
        setConfig(await loadConversionConfig(portableTextAdapter));
        setHistory(await loadHistory(portableTextAdapter));
      } catch (error) {
        setMessage(error instanceof Error ? error.message : String(error));
      }
    }

    void loadInitialState();
  }, []);

  function updateConfig(patch: Partial<ConversionConfig>) {
    setConfig((current) => ({ ...current, ...patch }));
  }

  async function chooseImages() {
    const selected = await open({
      multiple: true,
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg'] }]
    });

    if (!selected) {
      return;
    }

    const paths = Array.isArray(selected) ? selected : [selected];
    setTasks(createImageTasks(paths.map((path, index) => imagePathToTask(path, index))));
    setMessage(`已选择 ${paths.length} 张图片。`);
  }

  async function chooseOutputDirectory() {
    const selected = await open({
      directory: true,
      multiple: false
    });

    if (typeof selected === 'string') {
      updateConfig({ outputDirectory: selected });
    }
  }

  async function convertSingleTask(task: ImageTask, currentConfig: ConversionConfig): Promise<ImageTask> {
    const params = configToSizeParams(currentConfig);
    const imageBytes = new Uint8Array(await invoke<number[]>('read_binary_file', { path: task.sourcePath }));
    const sourceMatrix = await sampleImageBytesInBrowser(imageBytes, task.sourceFileName);
    const targetSize = calculateTargetSize(sourceMatrix, params);
    const risk = estimateConversionRisk(targetSize);

    if (risk.riskLevel === 'blocked') {
      throw new Error(risk.reasons.join('；'));
    }

    if (risk.riskLevel !== 'normal' && !currentConfig.forceLargeFile) {
      const confirmed = window.confirm(`${risk.reasons.join('；')}\n是否继续生成？`);
      if (!confirmed) {
        const cancelledTask = {
          ...task,
          originalWidth: sourceMatrix.width,
          originalHeight: sourceMatrix.height,
          targetWidth: targetSize.width,
          targetHeight: targetSize.height,
          status: 'cancelled' as const,
          errorMessage: '用户取消高风险转换'
        };
        const record = createHistoryRecord({
          id: cancelledTask.id,
          sourceFileName: cancelledTask.sourceFileName,
          outputPath: '',
          params: currentConfig,
          status: 'cancelled',
          message: cancelledTask.errorMessage
        });
        setHistory(await appendHistoryRecord(portableTextAdapter, record));
        return cancelledTask;
      }
    }

    const resizedMatrix = applySizeMode(sourceMatrix, params);
    const paletteMatrix = applyPalette(resizedMatrix, {
      paletteMode: currentConfig.paletteMode,
      paletteColorCount: currentConfig.paletteColorCount
    });
    const cellMatrix = toPixelCellMatrix(paletteMatrix);
    const outputPath = await createUniqueOutputPath(
      { pathExists: (path) => invoke<boolean>('path_exists', { path }) },
      outputDirectory,
      task.sourceFileName
    );
    const workbookBytes = await createPixelWorkbookBytes(cellMatrix, {
      cellWidth: currentConfig.cellWidth,
      rowHeight: currentConfig.rowHeight
    });

    await invoke<void>('write_binary_file', {
      path: outputPath,
      bytes: Array.from(workbookBytes)
    });

    const successTask = {
      ...task,
      originalWidth: sourceMatrix.width,
      originalHeight: sourceMatrix.height,
      targetWidth: resizedMatrix.width,
      targetHeight: resizedMatrix.height,
      status: 'success' as const,
      outputPath,
      errorMessage: ''
    };
    const record = createHistoryRecord({
      id: successTask.id,
      sourceFileName: successTask.sourceFileName,
      outputPath,
      params: currentConfig,
      status: 'success',
      message: `已生成 ${resizedMatrix.width}x${resizedMatrix.height}`
    });
    setHistory(await appendHistoryRecord(portableTextAdapter, record));

    return successTask;
  }

  async function exportImages() {
    if (tasks.length === 0 || isConverting) {
      return;
    }

    setIsConverting(true);
    setMessage('');
    await saveConversionConfig(portableTextAdapter, config);

    const updatedTasks: ImageTask[] = [];

    for (const task of tasks) {
      const processingTask = { ...task, status: 'processing' as const, errorMessage: '' };
      setTasks([...updatedTasks, processingTask, ...tasks.slice(updatedTasks.length + 1)]);

      try {
        updatedTasks.push(await convertSingleTask(processingTask, config));
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        const failedTask = { ...processingTask, status: 'failed' as const, errorMessage };
        const record = createHistoryRecord({
          id: failedTask.id,
          sourceFileName: failedTask.sourceFileName,
          outputPath: failedTask.outputPath,
          params: config,
          status: 'failed',
          message: errorMessage
        });
        const logEntry = createConversionFailureLogEntry({
          taskId: failedTask.id,
          sourceFileName: failedTask.sourceFileName,
          sourcePath: failedTask.sourcePath,
          outputPath: failedTask.outputPath,
          params: config,
          message: errorMessage
        });

        setHistory(await appendHistoryRecord(portableTextAdapter, record));
        await writeConversionFailureLog(portableTextAdapter, logEntry);
        updatedTasks.push(failedTask);
      }

      setTasks([...updatedTasks, ...tasks.slice(updatedTasks.length)]);
    }

    setIsConverting(false);
    setMessage('转换队列已完成。');
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <h1>Excel 像素画工具</h1>
          <p>{portablePaths ? `Portable root: ${portablePaths.root}` : '正在读取 portable root...'}</p>
        </div>
        <div className="toolbar">
          <button type="button" onClick={chooseImages} disabled={isConverting}>
            选择图片
          </button>
          <button type="button" onClick={exportImages} disabled={isConverting || tasks.length === 0}>
            导出
          </button>
        </div>
      </header>

      {message && <div className="notice">{message}</div>}

      <section className="workspace">
        <section className="panel queue-panel">
          <h2>图片队列</h2>
          <div className="task-list">
            {tasks.length === 0 ? (
              <p className="empty">未选择图片</p>
            ) : (
              tasks.map((task) => (
                <article className="task-row" key={task.id}>
                  <div>
                    <strong>{task.sourceFileName}</strong>
                    <span>{task.outputPath || task.sourcePath}</span>
                  </div>
                  <div className={`status status-${task.status}`}>{statusLabel(task.status)}</div>
                  {task.originalWidth && task.targetWidth && (
                    <span className="task-size">
                      {task.originalWidth}x{task.originalHeight} {'->'} {task.targetWidth}x{task.targetHeight}
                    </span>
                  )}
                  {task.errorMessage && <span className="error-text">{task.errorMessage}</span>}
                </article>
              ))
            )}
          </div>
        </section>

        <aside className="panel settings-panel">
          <h2>参数</h2>
          <label>
            尺寸模式
            <select value={config.sizeMode} onChange={(event) => updateConfig({ sizeMode: event.target.value as ConversionConfig['sizeMode'] })}>
              <option value="fit">最大宽高</option>
              <option value="width">指定宽度</option>
              <option value="exact">指定宽高</option>
              <option value="original">原图 1:1</option>
            </select>
          </label>
          <div className="field-grid">
            <label>
              宽度
              <input type="number" min="1" value={config.width} onChange={(event) => updateConfig({ width: Number(event.target.value) })} />
            </label>
            <label>
              高度
              <input type="number" min="1" value={config.height} onChange={(event) => updateConfig({ height: Number(event.target.value) })} />
            </label>
            <label>
              最大宽
              <input type="number" min="1" value={config.maxWidth} onChange={(event) => updateConfig({ maxWidth: Number(event.target.value) })} />
            </label>
            <label>
              最大高
              <input type="number" min="1" value={config.maxHeight} onChange={(event) => updateConfig({ maxHeight: Number(event.target.value) })} />
            </label>
            <label>
              列宽
              <input type="number" min="0.1" step="0.1" value={config.cellWidth} onChange={(event) => updateConfig({ cellWidth: Number(event.target.value) })} />
            </label>
            <label>
              行高
              <input type="number" min="0.1" step="0.1" value={config.rowHeight} onChange={(event) => updateConfig({ rowHeight: Number(event.target.value) })} />
            </label>
          </div>
          <label>
            调色板
            <select value={config.paletteMode} onChange={(event) => updateConfig({ paletteMode: event.target.value as ConversionConfig['paletteMode'] })}>
              <option value="limited">固定色数</option>
              <option value="unlimited">不限色</option>
            </select>
          </label>
          <label>
            色数
            <select
              value={config.paletteColorCount}
              onChange={(event) => updateConfig({ paletteColorCount: Number(event.target.value) as ConversionConfig['paletteColorCount'] })}
              disabled={config.paletteMode === 'unlimited'}
            >
              <option value={8}>8</option>
              <option value={16}>16</option>
              <option value={32}>32</option>
              <option value={64}>64</option>
            </select>
          </label>
          <label className="checkbox-row">
            <input type="checkbox" checked={config.forceLargeFile} onChange={(event) => updateConfig({ forceLargeFile: event.target.checked })} />
            允许高风险文件
          </label>
          <div className="output-row">
            <span>{outputDirectory}</span>
            <button type="button" onClick={chooseOutputDirectory} disabled={isConverting}>
              选择输出目录
            </button>
          </div>
        </aside>
      </section>

      <section className="panel history-panel">
        <h2>历史记录</h2>
        {history.length === 0 ? (
          <p className="empty">暂无历史记录</p>
        ) : (
          <div className="history-list">
            {history
              .slice()
              .reverse()
              .slice(0, 20)
              .map((record) => (
                <article className="history-row" key={`${record.id}-${record.createdAt}`}>
                  <strong>{record.sourceFileName}</strong>
                  <span>{record.status}</span>
                  <span>{record.outputPath || record.message}</span>
                  <time>{record.createdAt}</time>
                </article>
              ))}
          </div>
        )}
      </section>
    </main>
  );
}
