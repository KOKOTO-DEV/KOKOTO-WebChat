@echo off
REM KWC 5.4.0 CP4: collect existing build JARs without rebuilding.
REM Let the PowerShell script use $PSScriptRoot. Passing "%~dp0" as the
REM final argument may leave an extra quote after the final backslash.
setlocal EnableExtensions
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0collect-built-jars.ps1"
set "RC=%ERRORLEVEL%"
echo.
if "%RC%"=="0" (
  echo [KWC] Collection completed. All expected JARs passed per-file checks.
  echo [KWC] Output: "%~dp0collected-5.4.0"
) else (
  echo [KWC] Collection failed or the target matrix is incomplete. Exit code: %RC%
  echo [KWC] If generated, see STATUS.csv and logs under "%~dp0collected-5.4.0".
)
if /I not "%~1"=="--no-pause" pause
exit /b %RC%
