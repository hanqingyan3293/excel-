@echo off
setlocal
cd /d "%~dp0"

echo Starting Excel Pixel Art Tool in development mode...
echo.

if not exist node_modules (
  echo node_modules not found. Installing dependencies first...
  call npm install
  if errorlevel 1 goto :error
)

call npm run tauri:dev
if errorlevel 1 goto :error

exit /b 0

:error
echo.
echo Startup failed. Check the error message above.
pause
exit /b 1
