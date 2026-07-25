$ErrorActionPreference = 'Stop'

$Root = Resolve-Path (Join-Path $PSScriptRoot '..')
$TauriDir = Join-Path $Root 'src-tauri'
$DistRoot = Join-Path $Root 'dist-portable'
$PortableRoot = Join-Path $DistRoot 'ExcelPixelArtTool'
$ReleaseExe = Join-Path $TauriDir 'target\release\excel-pixel-art-tool.exe'

$resolvedRoot = [System.IO.Path]::GetFullPath($Root)
$resolvedDistRoot = [System.IO.Path]::GetFullPath($DistRoot)
$resolvedPortableRoot = [System.IO.Path]::GetFullPath($PortableRoot)

if (-not $resolvedPortableRoot.StartsWith($resolvedDistRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "Refusing to prepare portable output outside dist-portable."
}

Push-Location $Root
try {
  npm run build
}
finally {
  Pop-Location
}

Push-Location $TauriDir
try {
  cargo build --release
}
finally {
  Pop-Location
}

if (-not (Test-Path -LiteralPath $ReleaseExe)) {
  throw "Release executable was not found: $ReleaseExe"
}

if (Test-Path -LiteralPath $PortableRoot) {
  Remove-Item -LiteralPath $PortableRoot -Recurse -Force
}

New-Item -ItemType Directory -Force -Path $PortableRoot | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $PortableRoot 'data') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $PortableRoot 'logs') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $PortableRoot 'output') | Out-Null

Copy-Item -LiteralPath $ReleaseExe -Destination (Join-Path $PortableRoot 'excel-pixel-art-tool.exe') -Force
Copy-Item -LiteralPath (Join-Path $Root 'LICENSE') -Destination (Join-Path $PortableRoot 'LICENSE') -Force
Copy-Item -LiteralPath (Join-Path $Root 'README.md') -Destination (Join-Path $PortableRoot 'README.md') -Force
Copy-Item -LiteralPath (Join-Path $Root 'data\config.json') -Destination (Join-Path $PortableRoot 'data\config.json') -Force
Copy-Item -LiteralPath (Join-Path $Root 'data\history.json') -Destination (Join-Path $PortableRoot 'data\history.json') -Force

Write-Host "Portable package prepared at: $PortableRoot"
