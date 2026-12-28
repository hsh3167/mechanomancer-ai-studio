@echo off
chcp 65001 >nul
title AI Collab Studio - 최초 1회 자동 설치 및 실행

echo ============================================================
echo   AI Collab Studio (ChatGPT + Gemini + Muse 무료 단톡방)
echo   1단계: 구독 연동 CLI 설치 상태를 자동으로 점검합니다...
echo ============================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-windows.ps1"
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo [안내] Node.js 설치 후 이 파일을 다시 더블클릭해 주세요.
  pause
  exit /b 1
)

echo.
set /p OPEN_LOGIN="지금 3개 AI 로그인 창(codex login / agy / muse)을 한 번에 열어 드릴까요? (y/N): "
if /I "%OPEN_LOGIN%"=="Y" (
  start "1. ChatGPT Login" cmd /k "codex login"
  start "2. Gemini Login" cmd /k "agy"
  start "3. Meta Muse Login" cmd /k "muse"
  echo.
  echo [안내] 열린 창에서 웹 브라우저 로그인을 마친 뒤 아무 키나 누르면 단톡방이 시작됩니다!
  pause
)

call "%~dp0start-windows.bat"
