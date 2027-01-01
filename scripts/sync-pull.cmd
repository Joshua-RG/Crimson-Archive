@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0sync-pull.ps1" %*
exit /b %ERRORLEVEL%
