@echo off
title RHY - Neon Rhythm Action Local Server
echo ============================================
echo   RHY - Neon Rhythm Action Game Launcher
echo ============================================
echo Starting local server on http://localhost:4173 ...
start "" "http://localhost:4173"
python -m http.server 4173
pause
