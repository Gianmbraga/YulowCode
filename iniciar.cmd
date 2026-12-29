@echo off
setlocal enabledelayedexpansion
title YulowCode - feche esta janela para sair do helper
cd /d "%~dp0"

rem Se ja estiver aberto, so mostra a pagina de novo.
curl.exe -s -m 2 http://127.0.0.1:5199 | findstr /c:"YulowCode" >nul && (
    start "" http://127.0.0.1:5199
    exit /b
)

rem Com nvm, usa um Node 22 ou mais novo so nesta janela, sem mudar a versao dos outros projetos.
if defined NVM_HOME (
    for /d %%D in ("%NVM_HOME%\v*") do (
        for /f "tokens=1 delims=." %%M in ("%%~nxD") do (
            set "PRINCIPAL=%%M"
            set /a "NUMERO=!PRINCIPAL:v=!" 2>nul
            if !NUMERO! geq 22 set "NODE_DO_NVM=%%D"
        )
    )
)
if defined NODE_DO_NVM set "PATH=%NODE_DO_NVM%;%PATH%"

rem Sem nvm, vale o Node instalado no computador, desde que seja 22 ou mais novo.
set "VERSAO="
for /f "tokens=1 delims=." %%M in ('node -v 2^>nul') do set "VERSAO=%%M"
if not defined VERSAO goto semNode
set /a "PRINCIPAL=%VERSAO:v=%" 2>nul
if %PRINCIPAL% lss 22 goto semNode

set "YULOWCODE_ABRIR=1"
if not exist node_modules call npm install
node server/index.js
if errorlevel 1 pause
exit /b

:semNode
echo.
echo  O YulowCode precisa do Node 22 ou mais novo.
if defined VERSAO (echo  O Node encontrado e o %VERSAO%.) else (echo  Nenhum Node foi encontrado.)
echo  Instale em https://nodejs.org ou, com nvm, rode: nvm install 22
echo.
pause
