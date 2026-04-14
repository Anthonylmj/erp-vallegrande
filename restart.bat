@echo off
REM Script para detener TODOS los procesos Node y reiniciar limpio
echo.
echo ====================================
echo 🛑 Deteniendo procesos Node...
echo ====================================
echo.

REM Intenta detener con taskkill
taskkill /F /IM node.exe >nul 2>&1

REM Espera a que se cierre
timeout /t 3 /nobreak

echo.
echo ====================================
echo 🗑️  Limpiando caché...
echo ====================================
echo.

REM Opcional: limpiar session
rmdir /S /Q sessions >nul 2>&1

echo.
echo ====================================
echo 🚀 Iniciando servidor con cambios...
echo ====================================
echo.

npm start
