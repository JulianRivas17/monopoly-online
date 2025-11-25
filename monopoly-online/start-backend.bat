@echo off
echo Activando entorno virtual...
call backend\venv\Scripts\activate.bat

echo Cambiando al directorio backend...
cd backend

echo Iniciando servidor FastAPI...
echo Nota: Los warnings de KeyboardInterrupt durante el reload son normales en Windows
uvicorn app.main:app --reload --reload-dir app

pause

