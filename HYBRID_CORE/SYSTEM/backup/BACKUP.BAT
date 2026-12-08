@echo off
title CONTENT FACTORY - BACKUP SYSTEM

cd /d "%~dp0"

echo ==========================================
echo       CONTENT FACTORY BACKUP SYSTEM
echo ==========================================
echo.

python BACKUP.PY

echo.
echo ==========================================
echo Backup process finished.
echo ==========================================
pause