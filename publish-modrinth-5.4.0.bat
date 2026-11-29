@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 "%~dp0tools\publish-modrinth-5.4.0.py" --project-root "%~dp0." %*
) else (
  python "%~dp0tools\publish-modrinth-5.4.0.py" --project-root "%~dp0." %*
)
set "RC=%ERRORLEVEL%"
if not "%RC%"=="0" (
  echo [KWC Modrinth] FAILED. No automatic public release. See error above.
) else (
  echo [KWC Modrinth] FINISHED. This tool never publishes publicly. Draft web links may return 404; run review-modrinth-drafts.bat for offline review.
)
exit /b %RC%
