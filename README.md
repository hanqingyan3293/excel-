# Excel 像素画工具

一个 Windows 优先的本地桌面 GUI 工具，用于把图片转换为真正的 `.xlsx` Excel 像素画文件。

## 项目目标

用户选择 PNG/JPG 图片后，工具会把图片采样为像素矩阵，并生成一个 Excel 工作簿：

- 一个目标像素对应一个 Excel 单元格。
- 单元格背景色表示像素颜色。
- 行高和列宽调整为接近方形。
- PNG 透明像素导出为空白单元格。
- `.xlsx` 文件应能被 Microsoft Office Excel 正常打开并显示像素画。

## 第一版范围

### 做

- 单张图片转 `.xlsx`。
- 批量选择图片，使用统一参数串行导出多个 `.xlsx`。
- 尺寸模式：指定宽度、指定宽高、最大宽高、原图 1:1。
- 调色板模式：不限色、固定 8/16/32/64 色。
- 超大尺寸风险提示，允许用户取消或强制继续。
- 默认输出到 `output/`，也允许用户选择其他目录。
- 转换历史保存到 `data/history.json`。
- 配置保存到 `data/config.json`。
- 错误日志保存到 `logs/`。

### 不做

- 不做普通图片像素画导出。
- 不做账号、登录、云同步。
- 不做后端服务。
- 不做在线素材库。
- 不做复杂像素画编辑器。
- 不做移动端 App。
- 不做 CLI。

## 技术栈

- Tauri
- React
- Vite
- ExcelJS
- TypeScript

## 关键项目结构

```text
像素画工具/
├── AGENTS.md
├── README.md
├── LICENSE
├── docs/
│   ├── 需求说明.md
│   ├── 开发计划.md
│   └── 规格锁定.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── index.html
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── src-tauri/
│   ├── Cargo.toml
│   ├── Cargo.lock
│   ├── tauri.conf.json
│   ├── capabilities/
│   │   └── default.json
│   ├── icons/
│   │   └── icon.ico
│   ├── gen/
│   │   └── schemas/
│   └── src/
│       ├── lib.rs
│       └── main.rs
├── data/
│   ├── config.json
│   └── history.json
├── logs/
├── output/
├── tests/
│   ├── fixtures/
│   └── output/
└── reference/
    └── AI开发示例/
```

上面只列关键文件和目录。`src-tauri/icons/` 和 `src-tauri/gen/` 中还包含 Tauri 生成的图标与 schema 文件，不应手工删除。

## 便携目录规则

- 生产环境：以 exe 所在目录作为 portable root。
- 开发环境：以项目根目录作为 portable root。
- `data/`、`logs/`、`output/` 都应相对于 portable root 读写。
- 如果 portable root 不可写，界面必须提示用户移动工具目录或选择可写输出目录。

## 开发方式

本项目按 `docs/开发计划.md` 分 Step 开发。每次只执行一个 Step，完成后测试通过再进入下一步。

复制来的 AI 开发示例资料已保存在 `reference/AI开发示例/`。当前项目规范以根目录 `AGENTS.md`、`docs/需求说明.md`、`docs/开发计划.md` 和 `docs/规格锁定.md` 为准。

## Windows 双击脚本

项目根目录提供 3 个 `.bat` 文件：

| 文件 | 用途 |
|---|---|
| `start-dev.bat` | 启动开发版 Tauri GUI |
| `build-portable.bat` | 构建免安装便携版 |
| `package-portable-zip.bat` | 构建免安装便携版并打包为 zip |
| `run-portable.bat` | 运行已构建的便携版 |

第一次使用时先双击 `start-dev.bat`。如果尚未安装 `node_modules`，脚本会先执行 `npm install`，然后启动开发版应用。

## Windows 便携版构建

便携版构建命令：

```powershell
npm run portable:build
```

便携版 zip 打包命令：

```powershell
npm run portable:zip
```

该命令会生成：

```text
dist-portable/
└── ExcelPixelArtTool/
    ├── excel-pixel-art-tool.exe
    ├── LICENSE
    ├── README.md
    ├── data/
    │   ├── config.json
    │   └── history.json
    ├── logs/
    └── output/
```

发布或测试时移动整个 `ExcelPixelArtTool/` 目录即可。生产环境会以 `excel-pixel-art-tool.exe` 所在目录作为 portable root，因此 `data/`、`logs/`、`output/` 会跟随目录一起移动。

zip 文件会生成在：

```text
dist-portable/ExcelPixelArtTool-windows-portable-v0.1.1.zip
```

## 许可证

本项目使用 GPL-3.0 许可证。发布衍生版本时通常也需要继续开源。
