@echo off
cd /d "%~dp0"
where py >nul 2>nul && (py start.py) || (python start.py)
if errorlevel 1 (
  echo.
  echo Potrzebny jest Python 3: https://www.python.org/downloads/
  pause
)
