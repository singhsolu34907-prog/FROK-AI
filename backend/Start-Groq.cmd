@echo off
cd /d "%~dp0"
set "PYTHONPATH=%CD%\.localdeps"
python start_groq.py
pause
