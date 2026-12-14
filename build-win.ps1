# build-win.ps1
$ErrorActionPreference = "Stop"
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
$vs = "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
if (!(Test-Path $vs)) { throw "VS Build Tools not found. Install with: winget install Microsoft.VisualStudio.2022.BuildTools --override '--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended'" }
cmd.exe /c "`"$vs`" >nul 2>&1 && set PATH=%USERPROFILE%\.cargo\bin;%PATH% && cd /d $PSScriptRoot && npx tauri build --bundles nsis"
$exe = Get-ChildItem "$PSScriptRoot\src-tauri\target\release\bundle\nsis\*.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($exe) {
  New-Item -ItemType Directory -Force -Path "$PSScriptRoot\dist-builds\windows" | Out-Null
  Copy-Item $exe.FullName "$PSScriptRoot\dist-builds\windows\" -Force
  Write-Host "Windows EXE: $($exe.FullName)"
} else {
  Write-Host "Build finished but no .exe found. Check output above."
}
