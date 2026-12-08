
@echo off
title CONTENT FACTORY - PATCH SYSTEM

cd /d "%~dp0"

echo ==========================================
echo       CONTENT FACTORY PATCH SYSTEM
echo ==========================================
echo.

python PATCH.PY

echo.
echo ==========================================
echo Patch process finished.
echo ==========================================
pause
