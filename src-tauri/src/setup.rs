use crate::models::PciDevice;

pub fn detect_distro_pkg_manager() -> &'static str {
    if std::path::Path::new("/usr/bin/apt").exists() { "apt" }
    else if std::path::Path::new("/usr/bin/dnf").exists() { "dnf" }
    else if std::path::Path::new("/usr/bin/pacman").exists() { "pacman" }
    else if std::path::Path::new("/usr/bin/zypper").exists() { "zypper" }
    else { "unknown" }
}

pub fn build_full_setup_script(selected_gpu_addrs: &[String], all_devices: &[PciDevice]) -> String {
    let pm = detect_distro_pkg_manager();
    let install = match pm {
        "apt" => "sudo apt update && sudo apt install -y qemu-system-x86 qemu-utils ovmf swtpm swtpm-tools libvirt-daemon-system libvirt-clients virt-manager",
        "dnf" => "sudo dnf install -y @virtualization qemu-kvm qemu-img edk2-ovmf swtpm swtpm-tools virt-manager libvirt",
        "pacman" => "sudo pacman -S --needed --noconfirm qemu-full edk2-ovmf swtpm virt-manager libvirt dnsmasq",
        "zypper" => "sudo zypper install -y qemu-x86 qemu-tools ovmf swtpm virt-manager libvirt",
        _ => "# Install qemu, ovmf/edk2, swtpm, libvirt using your package manager",
    };

    let selected: Vec<&PciDevice> = all_devices.iter().filter(|d| selected_gpu_addrs.contains(&d.address)).collect();
    let ids: Vec<String> = selected.iter()
        .map(|d| format!("{}:{}", d.vendor_id, d.device_id))
        .collect::<std::collections::BTreeSet<_>>().into_iter().collect();
    let vfio_ids = if ids.is_empty() { "10de:xxxx,10de:yyyy".to_string() } else { ids.join(",") };

    format!(r#"#!/usr/bin/env bash
set -euo pipefail

echo "== VM Forge setup =="
echo "This script installs virtualization packages and configures VFIO/IOMMU for GPU passthrough."
echo "Review it before running. It will use sudo."
echo

# 1) Install packages
echo "[1/5] Installing packages..."
{install}

# 2) Enable libvirt (if present)
echo "[2/5] Enabling libvirt..."
if command -v systemctl >/dev/null 2>&1; then
  sudo systemctl enable --now libvirtd || true
fi

# 3) Add user to kvm/libvirt groups
echo "[3/5] Adding $USER to kvm/libvirt groups..."
sudo usermod -aG kvm "$USER" || true
sudo usermod -aG libvirt "$USER" || true
sudo usermod -aG input "$USER" || true

# 4) IOMMU kernel parameters (GRUB)
echo "[4/5] Checking IOMMU..."
if [ -d /sys/firmware/efi ]; then
  echo "UEFI system detected."
else
  echo "Legacy BIOS detected."
fi

if grep -q "intel_iommu=on" /proc/cmdline 2>/dev/null || grep -q "amd_iommu=on" /proc/cmdline 2>/dev/null; then
  echo "IOMMU already enabled in kernel cmdline."
else
  echo "IOMMU NOT enabled in kernel cmdline."
  echo "Add one of these to GRUB_CMDLINE_LINUX_DEFAULT in /etc/default/grub:"
  echo "  Intel CPU: intel_iommu=on iommu=pt"
  echo "  AMD CPU:   amd_iommu=on iommu=pt"
  echo "Then run: sudo grub-mkconfig -o /boot/grub/grub.cfg (or update-grub) and reboot."
fi

# 5) VFIO config (only meaningful when GPU IDs are set)
echo "[5/5] Writing VFIO config..."
sudo mkdir -p /etc/modprobe.d
cat <<'EOF' | sudo tee /etc/modprobe.d/vfio.conf
options vfio-pci ids={vfio_ids}
softdep nvidia pre: vfio-pci
softdep nouveau pre: vfio-pci
softdep nvidia_drm pre: vfio-pci
softdep nvidia_modeset pre: vfio-pci
softdep amdgpu pre: vfio-pci
softdep radeon pre: vfio-pci
EOF

# Ensure vfio modules load early
if [ -f /etc/mkinitcpio.conf ]; then
  echo "Arch-based system detected (mkinitcpio). Ensure vfio modules are in MODULES=() and rebuild initramfs: sudo mkinitcpio -P"
elif [ -d /etc/initramfs-tools ]; then
  cat <<'EOF' | sudo tee /etc/modules-load.d/vfio.conf
vfio
vfio_iommu_type1
vfio_pci
EOF
  echo "Updating initramfs..."
  sudo update-initramfs -u || true
elif [ -d /etc/dracut.conf.d ]; then
  cat <<'EOF' | sudo tee /etc/dracut.conf.d/vfio.conf
add_drivers+=" vfio vfio_iommu_type1 vfio_pci "
EOF
  echo "Rebuild dracut: sudo dracut -f"
fi

echo
echo "== Done =="
echo "If you changed GRUB or VFIO config, REBOOT is required."
echo "After reboot, verify: lsmod | grep vfio  and  find /sys/kernel/iommu_groups/ -type l | head"
"#,
        install = install,
        vfio_ids = vfio_ids,
    )
}
