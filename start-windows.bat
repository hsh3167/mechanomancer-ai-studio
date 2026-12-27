@echo off
chcp 65001 >nul
title Mechanomancer AI Studio (localhost:3456)

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [오류] Node.js 가 설치되어 있지 않습니다.
  echo https://nodejs.org 에서 Node.js LTS 버전을 먼저 설치해 주세요.
  pause
  exit /b 1
)

echo ============================================================
echo   Mechanomancer AI Studio 단톡방 서버를 시작합니다...
echo   브라우저에서 http://localhost:3456 이 자동으로 열립니다.
echo   (종료하려면 이 창을 닫거나 Ctrl+C 를 누르세요)
echo ============================================================

start "" cmd /c "timeout /t 1 /nobreak >nul && start http://localhost:3456"
node "%~dp0server.js"
pause
