@echo off
cd /d "%~dp0"
echo Starting Bento local server...
node scripts\local-server.mjs
pause
