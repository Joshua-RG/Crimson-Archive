@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0sync-pull.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"
powershell.exe -NoProfile -Command "$me=Get-CimInstance Win32_Process -Filter ('ProcessId='+$PID); $cmd=Get-CimInstance Win32_Process -Filter ('ProcessId='+$me.ParentProcessId); $gp=Get-CimInstance Win32_Process -Filter ('ProcessId='+$cmd.ParentProcessId); if ($gp -and $gp.Name -ieq 'explorer.exe') { exit 10 }"
if %ERRORLEVEL% EQU 10 (
    echo.
    pause
)
exit /b %EXIT_CODE%
