@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0sync-push.ps1" %*
exit /b %ERRORLEVEL%
