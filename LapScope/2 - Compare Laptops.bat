@echo off
REM ============================================================
REM  LapScope A-Z v4.1 - STEP 2: compare all checked laptops
REM  Developed by A-and-R Solution BD  (anwar.kus@gmail.com)
REM  Shows every laptop saved on this pendrive side by side,
REM  with score graphs. Delete one / reset all is available here.
REM  No Administrator needed. Works on any Windows 10/11 PC.
REM ============================================================
title A^&R LapScope A-Z - Compare laptops
cd /d "%~dp0"
if not exist "%~dp0app\checker.ps1" goto :missing
if not exist "%~dp0app\compare.html" goto :missing
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0app\checker.ps1" -Mode compare
if %errorlevel% neq 0 pause
exit /b

:missing
echo.
echo   A^&R LapScope A-Z: files missing!
echo   Copy the WHOLE "LapScope" folder to the pendrive.
echo.
pause
exit /b
