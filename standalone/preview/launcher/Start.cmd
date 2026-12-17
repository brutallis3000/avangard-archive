@echo off
setlocal
chcp 65001 >nul
where py.exe >nul 2>nul
if errorlevel 1 goto python
py -3 "%~dp0play.py"
goto done
:python
where python.exe >nul 2>nul
if errorlevel 1 goto missing
python.exe "%~dp0play.py"
:done
if not errorlevel 1 exit /b 0
echo Проверь версию Python, папку site и доступность порта 8611.
pause
exit /b 1
:missing
echo Для запуска нужен Python 3.9 или новее.
pause
exit /b 1
