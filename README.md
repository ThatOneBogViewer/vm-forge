# VM Forge 1.0.1
# IMPORTANT! If you want to use VM-Forge the right way please click Setup assistant after opening the app at the first time!


VM Forge is a Tauri 2 + Rust desktop app for creating and managing QEMU/KVM virtual machines on Linux, with a focus on GPU passthrough (VFIO) and a fast "pick an OS and go" workflow.

> The VM runtime is Linux-specific (KVM/QEMU/VFIO). The desktop UI can be packaged for Windows and Linux, but starting VMs and passthrough require a Linux host.

## Quickstart (one-line install)

Pick your line and paste it into a terminal:

| Platform | Command |
|---|---|
| **Debian / Ubuntu / Linux Mint / Pop!_OS** | `curl -fsSL https://raw.githubusercontent.com/ThatOneBogViewer/vm-forge/master/install.sh \| bash` |
| **Fedora / Arch / any other Linux** | `curl -fsSL https://raw.githubusercontent.com/ThatOneBogViewer/vm-forge/master/install.sh \| bash` |
| **Windows** | `powershell -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/ThatOneBogViewer/vm-forge/master/install.ps1 \| iex"` |

The Linux script detects your distro automatically and installs the right artifact:

- Debian family → downloads the `.deb` and installs it with `apt`
- Fedora, Arch, and everything else → installs the universal `.AppImage` to `~/.local/bin/vm-forge` and adds a desktop entry

Pin a different version with `VMFORGE_VERSION=v1.0.1 curl ... | bash` (Linux) or `$env:VMFORGE_VERSION='v1.0.1'` (Windows).

Manual installers are always available on the [releases page](https://github.com/ThatOneBogViewer/vm-forge/releases/latest).

## Highlights

- **Master-grade black/violet UI**: custom animated forge logo, tokenized design system, ambient lighting, refined typography, and purposeful motion with reduced-motion support.
- **Bilingual interface**: switch between English and German with the `DE` / `EN` button in the titlebar or inside the Setup Assistant. The choice is remembered locally.
- **Setup Assistant**: choose language and host components, provide GPU/audio PCI addresses, then generate a reviewable bash script. VM Forge never runs `sudo` for you.
- **Activity logs**: a local, filterable record of VM actions, ISO downloads, VFIO generation, assistant steps, and errors.
- **VM lifecycle**: create, start, install from ISO, stop, and delete QEMU VMs with QCOW2 disks.
- **OS catalog**: Windows 11, Windows 10, Ubuntu, Fedora, Debian, Arch Linux, Linux Mint, Pop!_OS, and NixOS, with direct ISO downloads where available and custom ISO paths as a fallback.
- **Sane defaults**: UEFI/OVMF, q35 machine, host CPU passthrough, virtio devices for Linux, and TPM/swtpm for Windows 11.
- **GPU passthrough (VFIO)**: detects PCI GPUs, audio functions, and IOMMU groups; generates exact `vfio-pci` bind commands, modprobe config, GRUB hints, and a full setup script for manual review.
- **Host diagnostics**: checks KVM, IOMMU, QEMU, and libvirt, and generates a host setup script.

## GPU passthrough: what is realistic

Passthrough depends on the host hardware and firmware, not on the guest OS. IOMMU must be enabled in BIOS/UEFI and the kernel, IOMMU groups must be clean, and the GPU must be bound to `vfio-pci`. No userspace app can bypass those requirements.

VM Forge implements the generic VFIO path that works with modern NVIDIA, AMD, and Intel GPUs when grouping is viable:

- scans `/sys/bus/pci` and `/sys/kernel/iommu_groups`
- detects GPU display functions and matching HDMI/DP audio functions
- generates the exact vendor/device IDs and bind commands for your card
- launches QEMU with `-device vfio-pci,host=...`
- applies common hypervisor-hiding flags for NVIDIA Windows guests

Known limits:

- Mixed IOMMU groups may need an ACS override, which is not applied automatically.
- Laptop iGPU/dGPU mux layouts can be difficult.
- NVIDIA driver behavior can change; the generated flags follow current common practice.
- macOS guests are not a target.

## Releases and builds

Release `1.0.1` is published on GitHub. The release workflow builds and attaches:

- Windows: `VM Forge_1.0.0_x64-setup.exe` (NSIS)
- Linux: `VM Forge_1.0.0_amd64.deb`
- Linux: `VM Forge_1.0.0_amd64.AppImage`

Linux packages are built by GitHub Actions on `ubuntu-24.04`; local Docker builds are not used. See `BUILD.md` for details.

## Local development

Prerequisites: Node.js 20+, Rust stable, and Tauri 2 system dependencies.

```bash
npm install
npm run tauri dev
```

Production build:

```bash
npm run tauri build
```

To build only one bundle family:

```bash
npx tauri build --bundles nsis
npx tauri build --bundles deb,appimage
```

## Runtime prerequisites on the VM host

- Linux with KVM (`/dev/kvm`, VT-x/AMD-V enabled)
- `qemu-system-x86_64` and `qemu-img`
- OVMF/edk2 firmware
- `swtpm` for Windows 11 TPM
- IOMMU enabled in BIOS and kernel for passthrough
- `vfio-pci` bound to the passthrough GPU

The **Host & Setup** page shows what is missing and generates a setup script. Generated scripts are never executed automatically.

## Data location

VM configs, disks, ISOs, and TPM state live in the per-user data directory:

- Linux: `~/.local/share/vm-forge/`
- Windows: `%LOCALAPPDATA%\vm-forge\`

## Project layout

```text
vm-forge/
  src-tauri/
    src/
      main.rs          # binary entry
      lib.rs           # Tauri builder and command registration
      commands.rs      # frontend commands
      models.rs        # data models
      system.rs        # host detection and prerequisites
      gpu.rs           # PCI/IOMMU scanning and VFIO command generation
      os_catalog.rs    # OS profiles and ISO URLs
      storage.rs       # persistence
      qemu.rs          # disk creation, QEMU args, process spawn
      setup.rs         # setup script generation
  src/
    main.js            # UI, wizard, i18n
    styles/main.css    # visual system
  index.html
  vite.config.js
  package.json
  BUILD.md
  CHANGELOG.md
  LICENSE
```

## License

MIT. See `LICENSE`.
