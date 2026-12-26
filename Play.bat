@echo off
rem Double-click to play. Uses the measured Arras ground if it has been built (docs\terrain-runbook.md).
cd /d "%~dp0"
set PYTHON=python
where py >nul 2>nul && set PYTHON=py
%PYTHON% Prototype\serve.py
pause
