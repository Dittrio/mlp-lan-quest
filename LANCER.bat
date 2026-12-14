@echo off
chcp 65001 >nul
cd /d "%~dp0"
title LAN Quest - Serveur
color 0A
echo.
echo  ========================================
echo    LAN QUEST - Serveur multijoueur
echo  ========================================
echo.
where node >nul 2>&1
if %errorlevel% neq 0 (
    color 0C
    echo  [ERREUR] Node.js n'est pas installe !
    echo  Telechargez-le ici : https://nodejs.org  ^(version LTS^)
    echo.
    pause
    exit /b 1
)
if not exist "node_modules" (
    echo  Premiere utilisation : installation en cours...
    echo  ^(patientez une minute, ne fermez pas cette fenetre^)
    echo.
    call npm install --production
    if %errorlevel% neq 0 (
        color 0C
        echo  [ERREUR] Installation echouee. Verifiez votre connexion.
        pause
        exit /b 1
    )
    echo  Installation terminee !
    echo.
)
echo  Demarrage du serveur...
echo.
node server.cjs
pause
