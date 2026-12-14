# build-linux.ps1 (requires Docker Desktop running)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
docker build -f Dockerfile.linux-build -t vm-forge-linux-build .
$cid = docker create vm-forge-linux-build
New-Item -ItemType Directory -Force -Path "$PSScriptRoot\dist-builds\linux" | Out-Null
docker cp "${cid}:/app/src-tauri/target/release/bundle/deb/." "$PSScriptRoot\dist-builds\linux\"
docker cp "${cid}:/app/src-tauri/target/release/bundle/appimage/." "$PSScriptRoot\dist-builds\linux\"
docker rm $cid | Out-Null
Write-Host "Linux artifacts copied to $PSScriptRoot\dist-builds\linux"
Get-ChildItem "$PSScriptRoot\dist-builds\linux" -File
