use crate::models::{IommuGroup, PciDevice};
use std::collections::BTreeMap;
use std::fs;
use std::path::Path;

fn read_trimmed(path: &Path) -> Option<String> {
    fs::read_to_string(path).ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty())
}

fn hex_id(path: &Path) -> String {
    read_trimmed(path)
        .unwrap_or_else(|| "0x0000".into())
        .trim_start_matches("0x")
        .to_string()
}

fn pci_class_name(class_code: &str) -> (String, bool, bool) {
    // class like 0x030000 (VGA), 0x030200 (3D), 0x040300 (audio)
    let c = class_code.trim_start_matches("0x");
    let prefix = if c.len() >= 4 { &c[0..4] } else { c };
    match prefix {
        "0300" => ("VGA Controller".into(), true, false),
        "0302" => ("3D Controller".into(), true, false),
        "0380" => ("Display Controller".into(), true, false),
        "0403" => ("HD Audio".into(), false, true),
        _ => (format!("Class {}", class_code), false, false),
    }
}

fn lookup_vendor_name(vendor: &str) -> String {
    // small built-in map; real lookup would parse pci.ids
    match vendor {
        "10de" => "NVIDIA".into(),
        "1002" | "1022" => "AMD".into(),
        "8086" => "Intel".into(),
        "1234" => "QEMU".into(),
        "1af4" => "Red Hat (Virtio)".into(),
        _ => format!("Vendor {}", vendor),
    }
}

pub fn scan_pci_devices() -> Vec<PciDevice> {
    let mut devices = Vec::new();
    let pci_path = Path::new("/sys/bus/pci/devices");
    let entries = match fs::read_dir(pci_path) {
        Ok(e) => e,
        Err(_) => return devices,
    };

    for entry in entries.flatten() {
        let dev_path = entry.path();
        let address = entry.file_name().to_string_lossy().to_string();
        let vendor_id = hex_id(&dev_path.join("vendor"));
        let device_id = hex_id(&dev_path.join("device"));
        let class_code = read_trimmed(&dev_path.join("class")).unwrap_or_else(|| "0x000000".into());
        let (class, is_gpu, is_audio) = pci_class_name(&class_code);

        // only expose display/audio/3d related devices as "interesting" but keep all for groups
        let iommu_group = fs::read_link(dev_path.join("iommu_group"))
            .ok()
            .and_then(|p| p.file_name().map(|n| n.to_string_lossy().to_string()))
            .unwrap_or_else(|| "none".into());

        let driver = fs::read_link(dev_path.join("driver"))
            .ok()
            .and_then(|p| p.file_name().map(|n| n.to_string_lossy().to_string()));

        let vendor_name = lookup_vendor_name(&vendor_id);
        let device_name = read_trimmed(&dev_path.join("label"))
            .unwrap_or_else(|| format!("{} {}", vendor_name, device_id.to_uppercase()));

        devices.push(PciDevice {
            address,
            vendor_id: vendor_id.clone(),
            device_id: device_id.clone(),
            vendor_name,
            device_name,
            class,
            iommu_group,
            driver,
            is_gpu,
            is_audio,
        });
    }

    devices.sort_by(|a, b| a.address.cmp(&b.address));
    devices
}

pub fn scan_gpus() -> Vec<PciDevice> {
    scan_pci_devices().into_iter().filter(|d| d.is_gpu || d.is_audio).collect()
}

pub fn scan_iommu_groups() -> Vec<IommuGroup> {
    let devices = scan_pci_devices();
    let mut map: BTreeMap<String, Vec<PciDevice>> = BTreeMap::new();
    for d in devices {
        map.entry(d.iommu_group.clone()).or_default().push(d);
    }

    let mut groups: Vec<IommuGroup> = map.into_iter().map(|(id, devices)| {
        // A group is "suitable" if it contains a GPU and no unrelated critical devices
        // (very rough heuristic: only display/audio/pcie bridges in the group)
        let has_gpu = devices.iter().any(|d| d.is_gpu);
        let all_safe = devices.iter().all(|d| {
            d.is_gpu || d.is_audio || d.class.contains("PCI bridge") || d.class.contains("Host bridge")
            || d.class.contains("ISA bridge") || d.class.contains("Class 0604") || d.class.contains("Class 0600")
            || d.class.contains("Class 0601") || d.class.starts_with("Class 06")
        });
        IommuGroup {
            suitable_for_passthrough: has_gpu && all_safe,
            id,
            devices,
        }
    }).collect();

    groups.sort_by(|a, b| a.id.parse::<u32>().unwrap_or(9999).cmp(&b.id.parse::<u32>().unwrap_or(9999)));
    groups
}

pub fn gpu_groups() -> Vec<IommuGroup> {
    scan_iommu_groups().into_iter().filter(|g| g.devices.iter().any(|d| d.is_gpu)).collect()
}

/// Build the shell commands needed to bind a PCI device list to vfio-pci.
/// These are returned as strings for the user to review/run (we don't auto-run sudo).
pub fn build_vfio_bind_commands(devices: &[PciDevice]) -> Vec<String> {
    let mut cmds = Vec::new();
    cmds.push("# Load vfio modules".into());
    cmds.push("sudo modprobe vfio vfio_pci vfio_iommu_type1".into());
    for d in devices {
        cmds.push(format!("# Bind {} ({}) to vfio-pci", d.address, d.device_name));
        if let Some(driver) = &d.driver {
            if driver != "vfio-pci" {
                cmds.push(format!("echo '{}' | sudo tee /sys/bus/pci/devices/{}/driver/unbind || true", d.address, d.address));
            }
        }
        if d.vendor_id == "0000" || d.device_id == "0000" {
            cmds.push(format!("# TODO: look up vendor/device IDs on the Linux host with: lspci -nn -s {}", d.address));
        } else {
            cmds.push(format!("echo '{} {}' | sudo tee /sys/bus/pci/drivers/vfio-pci/new_id || true", d.vendor_id, d.device_id));
        }
        cmds.push(format!("echo '{}' | sudo tee /sys/bus/pci/drivers/vfio-pci/bind || true", d.address));
    }
    cmds
}

pub fn build_vfio_boot_snippet(devices: &[PciDevice]) -> String {
    let ids: Vec<String> = devices.iter()
        .filter(|d| d.vendor_id != "0000" && d.device_id != "0000")
        .map(|d| format!("{}:{}", d.vendor_id, d.device_id))
        .collect::<std::collections::BTreeSet<_>>()
        .into_iter().collect();
    if ids.is_empty() {
        return "# Vendor/device IDs unknown (generated from manual PCI addresses).\n\
                # On the Linux host run: lspci -nn -s <address>\n\
                # Then set: options vfio-pci ids=<vendor>:<device>".into();
    }
    format!(
r#"# /etc/modprobe.d/vfio.conf
options vfio-pci ids={ids}
softdep nvidia pre: vfio-pci
softdep nouveau pre: vfio-pci
softdep amdgpu pre: vfio-pci
softdep radeon pre: vfio-pci

# Add to kernel cmdline (GRUB_CMDLINE_LINUX_DEFAULT):
#   intel_iommu=on iommu=pt    (Intel)
#   amd_iommu=on iommu=pt      (AMD)
# Then: sudo update-grub (or grub-mkconfig) and reboot."#,
        ids = ids.join(",")
    )
}
