# build-win.ps1
$ErrorActionPreference = "Stop"
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
$vs = "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
if (!(Test-Path $vs)) { throw "VS Build Tools not found. Install with: winget install Microsoft.VisualStudio.2022.BuildTools --override '--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended'" }
$msvcRoot = "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC"
$msvc = Get-ChildItem $msvcRoot -Directory | Sort-Object Name -Descending | Select-Object -First 1
if (!$msvc) { throw "MSVC toolchain not found under $msvcRoot" }
$linkDir = Join-Path $msvc.FullName "bin\Hostx64\x64"
$rcDir = "C:\Program Files (x86)\Windows Kits\10\bin\10.0.26100.0\x64"
$env:Path = "$linkDir;$rcDir;$env:USERPROFILE\.cargo\bin;$env:Path"
Write-Host "Using linker: $(Join-Path $linkDir 'link.exe')"
Push-Location $PSScriptRoot
try {
  npx tauri build --bundles nsis
} finally {
  Pop-Location
}
$exe = Get-ChildItem "$PSScriptRoot\src-tauri\target\release\bundle\nsis\*.exe" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if ($exe) {
  New-Item -ItemType Directory -Force -Path "$PSScriptRoot\dist-builds\windows" | Out-Null
  Copy-Item $exe.FullName "$PSScriptRoot\dist-builds\windows\" -Force
  Write-Host "Windows EXE: $($exe.FullName)"
} else {
  Write-Host "Build finished but no .exe found. Check output above."
}
