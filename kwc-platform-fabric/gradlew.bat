@echo off
REM KWC Windows batch file
REM Windows build and validation entry point; invokes PowerShell, Gradle, or Maven.
REM This batch file is a Windows build/validation entry point or helper that coordinates PowerShell, Gradle, and Maven work.
REM Use CRLF line endings for Windows CMD label and CALL compatibility.
REM Keep CRLF line endings because CMD label/call behavior depends on the Windows batch format.

setlocal EnableExtensions

for %%I in ("%~dp0.") do set "APP_HOME=%%~fI"
if not defined KWC_GRADLE_VERSION set "KWC_GRADLE_VERSION=9.3.1"
set "GRADLE_VERSION=%KWC_GRADLE_VERSION%"
set "DIST_NAME=gradle-%GRADLE_VERSION%"
if defined GRADLE_USER_HOME (
  set "CACHE_ROOT=%GRADLE_USER_HOME%\wrapper\dists\kwc-bootstrap-%GRADLE_VERSION%"
) else (
  set "CACHE_ROOT=%USERPROFILE%\.gradle\wrapper\dists\kwc-bootstrap-%GRADLE_VERSION%"
)
set "DIST_DIR=%CACHE_ROOT%\%DIST_NAME%"
set "DIST_URL=https://services.gradle.org/distributions/%DIST_NAME%-bin.zip"
set "GRADLE_BAT=%DIST_DIR%\bin\gradle.bat"
set "BOOTSTRAP_SCRIPT=%APP_HOME%\..\bootstrap-gradle-windows.ps1"

if not exist "%GRADLE_BAT%" (
  powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%BOOTSTRAP_SCRIPT%" -Version "%GRADLE_VERSION%" -CacheRoot "%CACHE_ROOT%" -DistributionUrl "%DIST_URL%"
  if errorlevel 1 goto bootstrapFailed
)
if not exist "%GRADLE_BAT%" goto bootstrapFailed

pushd "%APP_HOME%"
if errorlevel 1 exit /b 1
set "KWC_BUILD_ARGUMENTS=%*"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%APP_HOME%\..\run-gradle-windows.ps1" -GradleBat "%GRADLE_BAT%" -WorkingDirectory "%APP_HOME%"
set "GRADLE_EXIT=%ERRORLEVEL%"
popd
exit /b %GRADLE_EXIT%

:bootstrapFailed
echo ERROR: Failed to prepare Gradle %GRADLE_VERSION%. 1>&2
exit /b 1
