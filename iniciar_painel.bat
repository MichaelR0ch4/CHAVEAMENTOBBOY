@echo off
chcp 65001 >nul
title ALL STREET ROCK - Painel de Chaveamento com Banco de Dados
cd /d "%~dp0"
echo Iniciando servidor e banco de dados SQLite (banco/torneio.db)...
start "" http://localhost:8099
python servidor.py
pause
