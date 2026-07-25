# 提示词标签管理器 mini 版

> 一个用于学习 Codex AI 开发写代码的练习项目。

## 项目简介

本项目是一个纯前端、零依赖的提示词标签管理工具，旨在通过分步开发的方式，学习如何让 Codex 按规则、按步骤、按文件结构来写代码。

## 项目结构

```
提示词标签管理器-mini版/
├── AGENTS.md            # Codex 工作规则（每次开发前 Codex 先读这个）
├── README.md            # 项目说明（你正在看的这个）
├── docs/
│   ├── 需求说明.md       # 产品需求文档
│   └── 开发计划.md       # 分步开发计划
├── src/
│   ├── index.html       # 页面结构（占位）
│   ├── style.css        # 页面样式（占位）
│   └── app.js           # 交互逻辑（占位）
└── data/
    └── sample-tags.json # 示例提示词标签数据
```

## 学习目标

1. 理解 AGENTS.md 如何控制 Codex 的行为
2. 学会编写清晰的需求文档和开发计划
3. 学会让 Codex 按步骤、小步提交地开发
4. 学会验证和测试 Codex 生成的代码

## 如何使用

### 第一步：让 Codex 读 AGENTS.md

每次开发前，先让 Codex 读 `AGENTS.md`，这样它就知道项目规则。

### 第二步：按开发计划逐步执行

打开 `docs/开发计划.md`，从 Step 1 开始，让 Codex 逐个完成。

### 第三步：测试验证

每完成一个 Step，打开 `src/index.html` 在浏览器中查看效果。

## 技术栈

- HTML5
- CSS3
- JavaScript (ES6+)
- localStorage（数据存储）

> 零依赖，无需 npm install，无需后端服务。
