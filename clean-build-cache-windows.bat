@echo off
REM KWC Windows batch file
REM Windows build and validation entry point; invokes PowerShell, Gradle, or Maven.
REM This batch file is a Windows build/validation entry point or helper that coordinates PowerShell, Gradle, and Maven work.
REM Use CRLF line endings for Windows CMD label and CALL compatibility.
REM Keep CRLF line endings because CMD label/call behavior depends on the Windows batch format.

setlocal EnableExtensions
set "ROOT=%~dp0"
set "CACHE=%ROOT%.build-cache"
if not exist "%CACHE%" (
  echo [KWC] No project-local build cache exists: %CACHE%
  exit /b 0
)
echo [KWC] Removing project-local build cache:
echo       %CACHE%
rmdir /s /q "%CACHE%"
if exist "%CACHE%" (
  echo ERROR: Failed to remove %CACHE% 1>&2
  exit /b 1
)
echo [KWC] Project-local build cache removed.
exit /b 0
