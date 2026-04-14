@echo off
REM Script para detener todos los procesos Node y reiniciar el servidor

echo ============================================
echo Deteniendo todos los procesos Node.exe...
echo ============================================

taskkill /F /IM node.exe 2>nul

if %ERRORLEVEL% EQU 0 (
    echo ✅ Procesos Node detenidos
) else (
    echo ℹ️  No había procesos Node activos
)

timeout /t 2 /nobreak

echo.
echo ============================================
echo Iniciando servidor...
echo ============================================
echo.

npm start
