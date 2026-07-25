@echo off
setlocal
cd /d "%~dp0"

set "APP_EXE=%~dp0dist-portable\ExcelPixelArtTool\excel-pixel-art-tool.exe"

if not exist "%APP_EXE%" (
  echo Portable executable not found.
  echo.
  echo Run build-portable.bat first.
  pause
  exit /b 1
)

start "" "%APP_EXE%"
exit /b 0
