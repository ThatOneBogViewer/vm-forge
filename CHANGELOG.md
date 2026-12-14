# Changelog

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
