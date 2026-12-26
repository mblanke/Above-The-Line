# ABOVE THE LINES: Kronos (Windows 11, RTX 4090) bootstrap. Run in an elevated PowerShell from the repo root.
# Expected: winget tools, Python venv, git LFS, Claude Code, NvRTX engine location recorded.
$ErrorActionPreference = "Stop"
winget install --id Git.Git -e
winget install --id GitHub.cli -e
winget install --id Python.Python.3.11 -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Kitware.CMake -e
winget install --id OSGeo.QGIS -e          # brings GDAL; add C:\Program Files\QGIS*\bin to PATH
git lfs install
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r Tools\requirements.txt
npm install -g @anthropic-ai/claude-code
if (-not (Test-Path .claude\settings.local.json)) { Copy-Item .claude\settings.local.json.kronos.example .claude\settings.local.json }
$profileDir = Split-Path $PROFILE; if (-not (Test-Path $profileDir)) { New-Item -ItemType Directory $profileDir | Out-Null }
Write-Host "Manual steps:"
Write-Host "  1. Visual Studio 2022 with 'Game development with C++' workload (+ Windows 10/11 SDK, .NET)."
Write-Host "  2. Link GitHub to Epic, clone NVIDIA NvRTX branch of UE5 to C:\UE\NvRTX, run Setup.bat, GenerateProjectFiles.bat, build Development Editor."
Write-Host "  3. Set UE_ROOT in .claude\settings.local.json if not C:\UE\NvRTX."
Write-Host "Validate: python -c 'import osgeo' ; claude --version ; .\scripts\build_kronos.ps1 -Target Editor"
