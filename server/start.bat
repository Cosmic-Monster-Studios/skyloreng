@echo off
rem Start the Skylore server. First run installs NeoForge and downloads the mods (java Install.java).
setlocal
cd /d "%~dp0"

if "%JAVA%"=="" set "JAVA=java"
for /f "tokens=2 delims==" %%v in ('findstr /b "neoforge.version=" skylore-pack.properties') do set "NEO=%%v"
set "ARGS=libraries\net\neoforged\neoforge\%NEO%\win_args.txt"

"%JAVA%" -version >nul 2>&1 || (
  echo Skylore needs Java 21 or newer. Set JAVA to your Java 21 java.exe or put it on PATH.
  pause & exit /b 1
)

set "NEED_INSTALL="
if not exist "%ARGS%" set "NEED_INSTALL=1"
if not exist .skylore-installed set "NEED_INSTALL=1"
if defined NEED_INSTALL (
  "%JAVA%" Install.java || (pause & exit /b 1)
  type nul > .skylore-installed
)

findstr /b "eula=true" eula.txt >nul 2>&1 || (
  if not exist eula.txt (
    echo #By changing the setting below to TRUE you are indicating your agreement to our EULA ^(https://aka.ms/MinecraftEULA^).> eula.txt
    echo eula=false>> eula.txt
  )
  echo Read https://aka.ms/MinecraftEULA, then set eula=true in eula.txt and run this again.
  pause & exit /b 1
)

"%JAVA%" @user_jvm_args.txt @"%ARGS%" nogui %*
pause
