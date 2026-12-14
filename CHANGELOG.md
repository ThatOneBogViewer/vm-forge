# Changelog

## v1.0.1 - 2026-12-14

Polish and reliability pass after the first release.

- Replaced the interface with a black/violet control-center design system: custom animated forge logo, ambient aurora background, tokenized CSS, staggered entrances, shimmer sweeps, pulsing live states, and reduced-motion support.
- Added a four-step Setup Assistant: language selection, component customization (QEMU, OVMF, SWTPM, libvirt, VFIO, bridge), PCI address entry, review, and script generation.
- Added a local activity log with VM, download, VFIO, assistant, and UI events, plus filters, refresh, and clear controls.
- Added localization for the new assistant and log pages in English and German.
- Hardened Windows builds: VM start/install actions are visibly disabled and blocked in the backend with a clear Linux-host message.
- Fixed Rust warnings, Linux-only symbol gating, QEMU stderr logging, and setup script customization.
- Regenerated Tauri icons from the new brand mark and added `docs/DESIGN.md` plus an icon generation script.

## v1.0.0 - 2026-12-14

Initial release.

- Tauri 2 + Rust desktop app for QEMU/KVM VM management on Linux hosts.
- VM lifecycle: create/start/stop/delete, QCOW2 disks, UEFI/OVMF, q35 + KVM.
- OS catalog with ISO auto-download: Windows 11/10 (incl. evaluation ISOs), Ubuntu (Desktop/Server), Fedora, Debian, Arch Linux, Linux Mint, Pop!_OS, NixOS. Custom ISO path supported.
- Windows 11 defaults: TPM (swtpm) + UEFI.
- GPU passthrough (VFIO): PCI/IOMMU scan, GPU+audio selection, QEMU vfio-pci args, KVM signature hiding option, generated bind/modprobe/GRUB/setup scripts (review-before-run).
- Host & setup page: prerequisite checks and setup script generation.
- Dark industrial UI, guided VM creation wizard.
- Packaging targets: Windows NSIS (.exe), Linux .deb and .AppImage.
