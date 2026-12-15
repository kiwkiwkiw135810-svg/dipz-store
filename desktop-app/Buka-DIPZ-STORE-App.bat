@echo off
title DIPZ.STORE - Aplikasi Desktop
echo Membuka aplikasi DIPZ.STORE (GitHub Pages WebView)...
set URL=https://kiwkiwkiw135810-svg.github.io/dipz-store/

where msedge >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  start "" msedge --app=%URL% --window-size=1280,820
  exit /b 0
)

where chrome >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  start "" chrome --app=%URL% --window-size=1280,820
  exit /b 0
)

start "" %URL%
