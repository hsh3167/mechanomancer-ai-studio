# Mechanomancer AI Studio - Windows Subscription CLI Setup Script
# Run in PowerShell: powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1

$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Mechanomancer AI Studio - Windows 구독 CLI 자동 점검/설치" -ForegroundColor Cyan
Write-Host "  (API 키 과금 0원 · ChatGPT + Gemini + Meta Muse 연동)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[!] Node.js 가 설치되어 있지 않습니다." -ForegroundColor Red
    Write-Host "    https://nodejs.org 에서 LTS 버전(v22 권장)을 먼저 설치한 뒤 다시 실행해 주세요." -ForegroundColor Yellow
    exit 1
}

Write-Host "[OK] Node.js 감지됨: $(node --version)" -ForegroundColor Green
Write-Host ""

# 1. OpenAI Codex CLI (ChatGPT Plus / Pro)
if (Get-Command codex -ErrorAction SilentlyContinue) {
    Write-Host "[OK] 1. ChatGPT (Codex CLI) 이미 설치됨" -ForegroundColor Green
} else {
    $ans = Read-Host "1. ChatGPT 연동용 OpenAI Codex CLI (@openai/codex) 를 설치할까요? (Y/n)"
    if ($ans -eq "" -or $ans -match "^[Yy]") {
        npm install -g @openai/codex
    }
}

# 2. Google Antigravity CLI (Google AI Pro / 무료 계정)
$agyPath = Join-Path $env:LOCALAPPDATA "agy\bin\agy.exe"
if ((Get-Command agy -ErrorAction SilentlyContinue) -or (Test-Path $agyPath)) {
    Write-Host "[OK] 2. Gemini (Antigravity CLI - agy) 이미 설치됨" -ForegroundColor Green
} else {
    $ans = Read-Host "2. Gemini 연동용 Google Antigravity CLI (agy) 를 설치할까요? (Y/n)"
    if ($ans -eq "" -or $ans -match "^[Yy]") {
        irm https://antigravity.google/cli/install.ps1 | iex
    }
}

# 3. Meta Muse Code CLI (Meta Muse 구독 / 무료 티어)
if (Get-Command muse -ErrorAction SilentlyContinue) {
    Write-Host "[OK] 3. Meta Muse (Muse Code CLI) 이미 설치됨" -ForegroundColor Green
} else {
    $ans = Read-Host "3. Meta Muse 연동용 Muse Code CLI (muse) 를 설치할까요? (Y/n)"
    if ($ans -eq "" -or $ans -match "^[Yy]") {
        irm https://dev.meta.ai/install.ps1 | iex
    }
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  [최초 1회 구독 계정 브라우저 로그인 안내]" -ForegroundColor Yellow
Write-Host "  새 PowerShell 창을 열고 아직 로그인하지 않은 AI만 1회 로그인하세요:"
Write-Host "   1) ChatGPT 로그인 : codex login   (Sign in with ChatGPT 선택)"
Write-Host "   2) Gemini 로그인  : agy           (Continue with Google 로그인 후 /exit)"
Write-Host "   3) Muse 로그인    : muse          (브라우저 로그인 후 종료)"
Write-Host ""
Write-Host "  로그인이 끝나면 start-windows.bat 을 더블클릭해 단톡방을 실행하세요!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
