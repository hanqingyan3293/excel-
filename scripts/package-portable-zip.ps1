$ErrorActionPreference = 'Stop'

$Root = Resolve-Path (Join-Path $PSScriptRoot '..')
$PackageJson = Get-Content -Raw -LiteralPath (Join-Path $Root 'package.json') | ConvertFrom-Json
$Version = $PackageJson.version
$DistRoot = Join-Path $Root 'dist-portable'
$PortableRoot = Join-Path $DistRoot 'ExcelPixelArtTool'
$ZipPath = Join-Path $DistRoot "ExcelPixelArtTool-windows-portable-v$Version.zip"

$resolvedDistRoot = [System.IO.Path]::GetFullPath($DistRoot)
$resolvedZipPath = [System.IO.Path]::GetFullPath($ZipPath)

if (-not $resolvedZipPath.StartsWith($resolvedDistRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "Refusing to write zip outside dist-portable."
}

Push-Location $Root
try {
  npm run portable:build
}
finally {
  Pop-Location
}

if (-not (Test-Path -LiteralPath $PortableRoot)) {
  throw "Portable directory was not found: $PortableRoot"
}

if (Test-Path -LiteralPath $ZipPath) {
  Remove-Item -LiteralPath $ZipPath -Force
}

Compress-Archive -LiteralPath $PortableRoot -DestinationPath $ZipPath -CompressionLevel Optimal

Write-Host "Portable zip prepared at: $ZipPath"
