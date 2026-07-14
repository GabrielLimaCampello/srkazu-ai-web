@echo off
chcp 65001 >nul
title SrKazu AI - Servidor local
where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8080
  py -m http.server 8080
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:8080
  python -m http.server 8080
  goto :eof
)
echo.
echo Python nao foi encontrado.
echo Instale o Python ou publique os arquivos no GitHub Pages.
echo.
pause
