@echo off
setlocal
cd /d "%~dp0"
call "%~dp0publish-modrinth-5.4.0.bat" --review-drafts
set "RC=%ERRORLEVEL%"
if not "%RC%"=="0" (
  echo [KWC Modrinth] Review creation failed. No public release was attempted.
  exit /b %RC%
)
echo [KWC Modrinth] Open the MODRINTH_DRAFT_REVIEW_5.4.0.html file in the newest collected-5.4.0 folder.
exit /b 0
