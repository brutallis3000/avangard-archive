@echo off
cd /d "%~dp0"
chcp 65001 >nul
where py.exe >nul 2>nul
if errorlevel 1 goto python
py -3 play.py
goto done
:python
python play.py
:done
if errorlevel 1 (
  echo Please install Python 3.9 or later and check port 8611.
  pause
)
