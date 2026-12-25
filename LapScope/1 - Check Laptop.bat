@echo off
REM ============================================================
REM  LapScope A-Z v4.2 - STEP 1: check THIS laptop
REM  Developed by A-and-R Solution BD  (anwar.kus@gmail.com)
REM  Asks for Administrator (battery, SSD, BIOS-lock data).
REM  If refused, still runs with limited checks.
REM  Supported: Windows 10 / 11. Nothing is installed.
REM ============================================================
title A^&R LapScope A-Z - Check this laptop
cd /d "%~dp0"
set "ARLS_ROOT=%~dp0"

if not exist "%~dp0app\checker.ps1" goto :missing
if not exist "%~dp0app\report.html" goto :missing
if not exist "%~dp0app\core.js" goto :missing

powershell -NoProfile -Command "if ($PSVersionTable.PSVersion.Major -lt 3) { exit 9 }" >nul 2>&1
if %errorlevel% equ 9 goto :oldwin

REM v3.3: remove the "downloaded from the internet" mark from our own files (harmless if absent)
powershell -NoProfile -Command "Get-ChildItem -LiteralPath $env:ARLS_ROOT -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue" >nul 2>&1

net session >nul 2>&1
if %errorlevel% equ 0 goto :run

if "%~1"=="noadmin" goto :run
echo.
echo   Asking for Administrator permission... (click YES)
REM v3.1 fix: elevate PowerShell directly (not this .bat). Windows starts an elevated
REM .bat through "cmd /c", which breaks when the folder name has & ( ) -- e.g.
REM "A&R LapScope A-Z v3.1 (battery check)" -- and the window closed at once.
set "ARLS_DIR=%~dp0"
powershell -NoProfile -Command "$d = $env:ARLS_DIR; $q = [char]34; try { Start-Process powershell.exe -Verb RunAs -WorkingDirectory $d -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -File ' + $q + $d + 'app\checker.ps1' + $q + ' -Mode check') -ErrorAction Stop; exit 0 } catch { exit 1 }"
if %errorlevel% equ 0 exit /b
echo.
echo   Admin permission was not given. Running with LIMITED checks...
echo.
"%~f0" noadmin
exit /b

:run
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0app\checker.ps1" -Mode check
if %errorlevel% neq 0 pause
exit /b

:oldwin
echo.
echo   This tool needs Windows 10 or 11.
echo   Open "app\report.html" in Chrome/Edge to run the tests only.
echo.
pause
exit /b

:missing
echo.
echo   A^&R LapScope A-Z: files missing!
echo   Copy the WHOLE "LapScope" folder to the pendrive.
echo   Do not run it from inside the ZIP file - extract it first.
echo.
pause
exit /b
