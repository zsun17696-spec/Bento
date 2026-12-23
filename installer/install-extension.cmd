@echo off
setlocal
set "SRC=%~dp0extension"
set "DEST=%LOCALAPPDATA%\BentoExtension"
if not exist "%SRC%\manifest.json" (
  echo [Bento] extension folder not found. Please extract the whole zip first.
  pause
  exit /b 1
)
if not exist "%DEST%" mkdir "%DEST%"
xcopy "%SRC%\*" "%DEST%\" /E /I /Y >nul
if errorlevel 1 (
  echo [Bento] Failed to copy extension files.
  pause
  exit /b 1
)
if /i "%~1"=="--no-open" goto :afterclip
powershell -NoProfile -Command "Set-Clipboard -Value '%DEST%'" >nul 2>nul
if errorlevel 1 echo %DEST%| clip >nul 2>nul
:afterclip
echo.
echo [Bento] Extension files copied to:
echo   %DEST%
echo The path has been copied to your clipboard.
echo.
echo Next steps in Chrome:
echo   1. Turn on "Developer mode" at the top right.
echo   2. Click "Load unpacked" at the top left.
echo   3. Press Ctrl+V in the folder dialog and press Enter.
echo.
if /i "%~1"=="--no-open" goto :done
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%CHROME%" (
  start "" "%CHROME%" "chrome://extensions/"
) else (
  start "" "chrome://extensions/"
)
:done
if /i "%~1"=="--no-open" exit /b 0
pause
