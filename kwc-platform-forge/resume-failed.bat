@echo off
REM KWC Forge: retry only this target and the later exact targets, reusing build cache.
REM Example: resume-failed.bat 1.21.5
REM This is a recovery helper, NOT a substitute for a clean 48-target release validation.
setlocal EnableExtensions EnableDelayedExpansion
set "START=%~1"
if not defined START set "START=1.21.5"
set "TARGETS=1.18.2 1.19.2 1.19.4 1.20.1 1.20.2 1.20.4 1.20.6 1.21.1 1.21.3 1.21.4 1.21.5 1.21.8 1.21.10 1.21.11 26.1.2 26.2 26.3"
set "FOUND=0"
for %%V in (%TARGETS%) do if /I "%%V"=="!START!" set "FOUND=1"
if "!FOUND!"=="0" (
  echo ERROR: Unsupported Forge target: !START! 1>&2
  echo Usage: resume-failed.bat [first-target] 1>&2
  exit /b 2
)
set "STARTED=0"
for %%V in (%TARGETS%) do (
  if /I "%%V"=="!START!" set "STARTED=1"
  if "!STARTED!"=="1" (
    echo [KWC Forge] Resuming target %%V without clean...
    call "%~dp0build-target.bat" %%V --fast
    if errorlevel 1 (
      echo [KWC Forge] STOP: %%V failed. Prior target JARs remain on disk. 1>&2
      exit /b 1
    )
  )
)
echo [KWC Forge] Resume completed. Run collect-built-jars.bat to validate all 48 existing JARs.
exit /b 0
