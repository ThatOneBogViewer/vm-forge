# VM Forge one-line installer (Windows)
#
#   powershell -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/ThatOneBogViewer/vm-forge/master/install.ps1 | iex"
#
# Pulls the NSIS installer from the GitHub release and runs it silently.
# Override version:  $env:VMFORGE_VERSION = 'v1.0.1'

$ErrorActionPreference = 'Stop'

$Repo = 'ThatOneBogViewer/vm-forge'
$Tag = if ($env:VMFORGE_VERSION) { $env:VMFORGE_VERSION } else { 'v1.0.1' }
$Api = "https://api.github.com/repos/$Repo/releases/tags/$Tag"
$Headers = @{ 'User-Agent' = 'vm-forge-installer' }

function Step([string]$Message) { Write-Host "  * $Message" -ForegroundColor Cyan }
function Success([string]$Message) { Write-Host "  OK  $Message" -ForegroundColor Green }

Write-Host "VM Forge installer ($Tag)" -ForegroundColor White

try {
    Step 'Fetching release metadata...'
    $release = Invoke-RestMethod -Uri $Api -Headers $Headers
} catch {
    throw "Release '$Tag' not found or GitHub is unreachable: $_"
}

$asset = $release.assets | Where-Object { $_.name -like '*.exe' } | Select-Object -First 1
if (-not $asset) {
    throw "No Windows installer (.exe) found in release '$Tag'."
}

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Warning 'Not running as Administrator. If the installer requires elevation, rerun from an elevated PowerShell.'
}

$tmp = Join-Path $env:TEMP 'vm-forge-setup.exe'
try {
    Step "Downloading $($asset.name) ..."
    Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $tmp -Headers $Headers

    Step 'Running installer (silent)...'
    $process = Start-Process -FilePath $tmp -ArgumentList '/S' -Wait -PassThru
    if ($process.ExitCode -ne 0) {
        throw "Installer exited with code $($process.ExitCode)."
    }
    Success 'VM Forge installed. Launch it from the Start menu.'
} finally {
    if (Test-Path $tmp) {
        Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    }
}
