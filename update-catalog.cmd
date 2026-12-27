@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  start "" "%~dp0scripts\catalog-editor.html"
  exit /b 0
)
if /i not "%~x1"==".json" (
  echo Drop the JSON exported from the Bento catalog editor here.
  pause
  exit /b 1
)
node scripts\build-catalog.mjs --apply "%~f1"
if errorlevel 1 (
  echo Update failed. Review the message above.
  pause
  exit /b 1
)
node scripts\build-preview.mjs "Bento-Discover.html"
if errorlevel 1 (
  echo Catalog updated locally but preview creation failed.
  pause
  exit /b 1
)
echo Updated the local catalog and Bento-Discover.html. No deployment was made.
pause
