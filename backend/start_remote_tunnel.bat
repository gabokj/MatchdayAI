@echo off
echo ============================================================
echo   Matchday AI — Modo Remoto (PC Local + Tunnel para Vercel)
echo ============================================================
echo.
echo 1. Iniciando motor Python (FFmpeg + faster-whisper + YouTube)...
start "Matchday AI Backend" cmd /k "cd /d "%~dp0" && if exist .venv\Scripts\python.exe (.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000) else (python -m uvicorn main:app --host 127.0.0.1 --port 8000)"

echo 2. Verificando cloudflared para gerar URL HTTPS publica...
where cloudflared >nul 2>nul
if %errorlevel% neq 0 (
  echo.
  echo [AVISO] cloudflared nao encontrado no PATH.
  echo Instale uma unica vez com: winget install Cloudflare.cloudflared
  echo Depois rode este arquivo novamente para obter sua URL publica HTTPS!
  pause
  exit /b 1
)

echo.
echo Copie a URL https://....trycloudflare.com que aparecera abaixo
echo e cole no campo "Servico Python" dentro do Matchday AI na Vercel!
echo.
cloudflared tunnel --url http://127.0.0.1:8000
