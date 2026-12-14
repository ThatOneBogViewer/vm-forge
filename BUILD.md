# VM Forge - Build Notes

## Current state

- Version: `1.0.0`
- Frontend: Vite + vanilla JS, bilingual English/German UI
- Backend: Rust + Tauri 2
- Windows installer: NSIS `.exe`
- Linux packages: `.deb` and `.AppImage`
- Local Docker builds are intentionally not used. Linux packages are produced by GitHub Actions.

## Automated release build

Publishing a GitHub release tagged `v1.0.0` triggers `.github/workflows/release.yml`.

The workflow runs two parallel jobs:

1. **windows** (`windows-latest`)
   - `npm ci`
   - `npx tauri build --bundles nsis`
   - attaches `*.exe` to the release

2. **linux** (`ubuntu-24.04`)
   - installs Tauri 2 system libraries
   - `npm ci`
   - `npx tauri build --bundles deb,appimage`
   - attaches `*.deb` and `*.AppImage` to the release

This avoids local container builds and produces native packages on the target platforms.

## Local Windows build

Requires Rust stable, Node.js, and Visual Studio Build Tools with the C++ workload.

```powershell
cd C:\Users\Tower\vm-forge
powershell -ExecutionPolicy Bypass -File .\build-win.ps1
```

Artifact: `src-tauri\target\release\bundle\nsis\VM Forge_1.0.0_x64-setup.exe`

If `link.exe` or `kernel32.lib` cannot be found, run from a Visual Studio developer prompt so that `vcvars64.bat` has configured the MSVC environment.

## Local Linux build

Native Linux host with Tauri 2 dependencies:

```bash
npm install
npx tauri build --bundles deb,appimage
```

Artifacts:

```text
src-tauri/target/release/bundle/deb/*.deb
src-tauri/target/release/bundle/appimage/*.AppImage
```

On Debian 12 / Ubuntu 24.04 the required WebKit package is `libwebkit2gtk-4.1-dev`.

## Development

```bash
npm install
npm run tauri dev
```

The frontend alone can be built and previewed with:

```bash
npm run build
npm run preview
```

## Notes

- The app manages QEMU/KVM virtual machines; VM execution and GPU passthrough only work on Linux hosts.
- GPU passthrough uses the generic VFIO path and generates scripts for manual review. It never runs `sudo` automatically.
- The OS catalog includes Windows 11/10 plus Ubuntu, Fedora, Debian, Arch Linux, Linux Mint, Pop!_OS, and NixOS.
- The UI language can be switched at runtime between English and German.
