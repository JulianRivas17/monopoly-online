# Script para iniciar el backend de Monopoly Online
Write-Host "Activando entorno virtual..." -ForegroundColor Green
& ".\backend\venv\Scripts\Activate.ps1"

Write-Host "Cambiando al directorio backend..." -ForegroundColor Green
Set-Location backend

Write-Host "Iniciando servidor FastAPI..." -ForegroundColor Green
Write-Host "Nota: Los warnings de KeyboardInterrupt durante el reload son normales en Windows" -ForegroundColor Yellow
uvicorn app.main:app --reload --reload-dir app

