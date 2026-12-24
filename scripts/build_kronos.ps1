param([ValidateSet("Editor","Game")][string]$Target = "Editor")
# Builds the ABOVE THE LINES UE5 project on Kronos. Expected: UnrealBuildTool output, exit 0.
$ErrorActionPreference = "Stop"
if ($env:COMPUTERNAME -ne "KRONOS") { Write-Error "This script only runs on Kronos (got $env:COMPUTERNAME)"; exit 2 }
$ue = if ($env:UE_ROOT) { $env:UE_ROOT } else { "C:\UE\NvRTX" }
$uproject = Resolve-Path "Game\AboveTheLines.uproject"
$t = if ($Target -eq "Editor") { "AboveTheLinesEditor" } else { "AboveTheLines" }
$sw = [Diagnostics.Stopwatch]::StartNew()
& "$ue\Engine\Build\BatchFiles\Build.bat" $t Win64 Development -Project="$uproject" -WaitMutex
$code = $LASTEXITCODE
Write-Host "Build $t exit=$code in $($sw.Elapsed.ToString())"
exit $code
