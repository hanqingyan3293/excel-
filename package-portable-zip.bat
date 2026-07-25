@echo off
setlocal
cd /d "%~dp0"

echo Building portable zip package...
echo.

if not exist node_modules (
  echo node_modules not found. Installing dependencies first...
  call npm install
  if errorlevel 1 goto :error
)

call npm run portable:zip
if errorlevel 1 goto :error

echo.
echo Portable zip is ready in:
echo %~dp0dist-portable
pause
exit /b 0

:error
echo.
echo Portable zip packaging failed. Check the error message above.
pause
exit /b 1
