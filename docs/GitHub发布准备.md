# GitHub 发布准备

## 目标仓库

- GitHub 账号：`hanqingyan3293`
- 建议仓库名：`excel-pixel-art-tool`
- 建议可见性：Public
- 许可证：GPL-3.0

## 当前本机连接状态

已安装 GitHub CLI：

```powershell
gh --version
```

当前 `gh` 登录账号不是目标账号，而是：

```text
tianshuihanyun
```

发布到 `hanqingyan3293` 前需要切换或登录正确账号：

```powershell
gh auth login
gh auth status
gh api user --jq .login
```

确认输出为：

```text
hanqingyan3293
```

## 本地准备命令

构建便携版 zip：

```powershell
npm run portable:zip
```

生成文件：

```text
dist-portable/ExcelPixelArtTool-windows-portable-v0.1.0.zip
```

## 创建仓库并推送

确认已登录 `hanqingyan3293` 后执行：

```powershell
gh repo create hanqingyan3293/excel-pixel-art-tool --public --source . --remote origin --push
```

## 创建首个发行版

推送标签后 GitHub Actions 会自动构建 zip 并创建 Release：

```powershell
git tag v0.1.0
git push origin v0.1.0
```

也可以本地手动上传已经生成的 zip：

```powershell
gh release create v0.1.0 dist-portable/ExcelPixelArtTool-windows-portable-v0.1.0.zip --title "Excel 像素画工具 v0.1.0" --notes-file docs/release-notes/v0.1.0.md
```
