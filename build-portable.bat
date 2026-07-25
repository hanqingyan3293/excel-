@echo off
setlocal
cd /d "%~dp0"

echo Building portable Excel Pixel Art Tool package...
echo.

if not exist node_modules (
  echo node_modules not found. Installing dependencies first...
  call npm install
  if errorlevel 1 goto :error
)

call npm run portable:build
if errorlevel 1 goto :error

echo.
echo Portable package is ready:
echo %~dp0dist-portable\ExcelPixelArtTool
pause
exit /b 0

:error
echo.
echo Portable build failed. Check the error message above.
pause
exit /b 1
