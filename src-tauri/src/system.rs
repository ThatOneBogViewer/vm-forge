use crate::models::HostInfo;
use std::process::Command;

#[cfg(target_os = "windows")]
fn windows_cpu_and_memory() -> (String, u64) {
    fn ps(expr: &str) -> Option<String> {
        let out = Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", expr])
            .output()
            .ok()?;
        let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
        if s.is_empty() { None } else { Some(s) }
    }

    let cpu = ps("(Get-CimInstance Win32_Processor | Select-Object -First 1).Name")
        .unwrap_or_else(|| "Unknown CPU".into());
    let memory_mb = ps("[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1MB)")
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(0);
    (cpu, memory_mb)
}

#[cfg(target_os = "windows")]
fn windows_version() -> String {
    Command::new("cmd")
        .args(["/C", "ver"])
        .output()
        .ok()
        .and_then(|o| String::from_utf8(o.stdout).ok())
        .and_then(|s| s.lines().find(|l| l.to_lowercase().contains("windows")).map(|l| l.trim().to_string()))
        .unwrap_or_else(|| "Windows".into())
}

pub fn detect_host() -> HostInfo {
    #[cfg(target_os = "linux")]
    {
        let os = std::fs::read_to_string("/etc/os-release")
            .ok()
            .and_then(|s| {
                s.lines()
                    .find(|l| l.starts_with("PRETTY_NAME="))
                    .map(|l| l.trim_start_matches("PRETTY_NAME=").trim_matches('"').to_string())
            })
            .unwrap_or_else(|| "Linux".into());

        let kernel = Command::new("uname").arg("-r").output()
            .ok().and_then(|o| String::from_utf8(o.stdout).ok())
            .map(|s| s.trim().to_string()).unwrap_or_default();

        let cpu = std::fs::read_to_string("/proc/cpuinfo").ok()
            .and_then(|s| s.lines().find(|l| l.starts_with("model name")).map(|l| {
                l.split(':').nth(1).unwrap_or("").trim().to_string()
            }))
            .unwrap_or_else(|| "Unknown CPU".into());

        let cpu_cores = std::thread::available_parallelism().map(|n| n.get() as u32).unwrap_or(2);
        let memory_mb = std::fs::read_to_string("/proc/meminfo").ok()
            .and_then(|s| s.lines().find(|l| l.starts_with("MemTotal:")).and_then(|l| {
                l.split_whitespace().nth(1).and_then(|n| n.parse::<u64>().ok()).map(|kb| kb / 1024)
            }))
            .unwrap_or(0);

        let kvm_available = std::path::Path::new("/dev/kvm").exists();
        let iommu_enabled = std::path::Path::new("/sys/kernel/iommu_groups").exists()
            && std::fs::read_dir("/sys/kernel/iommu_groups").map(|mut d| d.next().is_some()).unwrap_or(false);
        let virtio_available = Command::new("which").arg("virtiofsd").output().map(|o| o.status.success()).unwrap_or(false);
        let qemu_version = Command::new("qemu-system-x86_64").arg("--version").output()
            .ok().and_then(|o| String::from_utf8(o.stdout).ok())
            .and_then(|s| s.lines().next().map(|l| l.trim().to_string()));
        let libvirt_available = Command::new("which").arg("virsh").output().map(|o| o.status.success()).unwrap_or(false);

        HostInfo {
            os, kernel, cpu, cpu_cores, memory_mb,
            kvm_available, iommu_enabled, virtio_available,
            qemu_version, libvirt_available, is_linux: true,
        }
    }

    #[cfg(target_os = "windows")]
    {
        let (cpu, memory_mb) = windows_cpu_and_memory();
        HostInfo {
            os: windows_version(),
            kernel: std::env::consts::OS.into(),
            cpu,
            cpu_cores: std::thread::available_parallelism().map(|n| n.get() as u32).unwrap_or(2),
            memory_mb,
            kvm_available: false,
            iommu_enabled: false,
            virtio_available: false,
            qemu_version: None,
            libvirt_available: false,
            is_linux: false,
        }
    }

    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
    {
        HostInfo {
            os: std::env::consts::OS.into(),
            kernel: std::env::consts::OS.into(),
            cpu: "Unknown CPU".into(),
            cpu_cores: std::thread::available_parallelism().map(|n| n.get() as u32).unwrap_or(2),
            memory_mb: 0,
            kvm_available: false,
            iommu_enabled: false,
            virtio_available: false,
            qemu_version: None,
            libvirt_available: false,
            is_linux: false,
        }
    }
}

#[cfg(target_os = "linux")]
pub fn check_prerequisites() -> Vec<String> {
    let mut issues = Vec::new();
    if !std::path::Path::new("/dev/kvm").exists() {
        issues.push("KVM not available (/dev/kvm missing). Enable virtualization in BIOS (VT-x/AMD-V) and load kvm modules.".into());
    }
    if Command::new("which").arg("qemu-system-x86_64").output().map(|o| !o.status.success()).unwrap_or(true) {
        issues.push("qemu-system-x86_64 not found. Install qemu (e.g. `sudo pacman -S qemu-full` or `sudo apt install qemu-system-x86`).".into());
    }
    if Command::new("which").arg("qemu-img").output().map(|o| !o.status.success()).unwrap_or(true) {
        issues.push("qemu-img not found. Install qemu-utils/qemu-img.".into());
    }
    if Command::new("which").arg("swtpm").output().map(|o| !o.status.success()).unwrap_or(true) {
        issues.push("swtpm not found (needed for Windows 11 TPM). Install swtpm.".into());
    }
    if Command::new("which").arg("ovmf").output().map(|o| !o.status.success()).unwrap_or(true) {
        let ovmf_paths = [
            "/usr/share/OVMF/OVMF_CODE.fd",
            "/usr/share/edk2/x64/OVMF_CODE.fd",
            "/usr/share/edk2-ovmf/x64/OVMF_CODE.fd",
            "/usr/share/qemu/ovmf-x86_64.bin",
        ];
        if !ovmf_paths.iter().any(|p| std::path::Path::new(p).exists()) {
            issues.push("OVMF/UEFI firmware not found. Install edk2-ovmf/ovmf.".into());
        }
    }
    issues
}

#[cfg(not(target_os = "linux"))]
pub fn check_prerequisites() -> Vec<String> {
    vec!["VM execution requires a Linux host with KVM/QEMU. This build can manage VM configs, download ISOs and generate VFIO scripts, but cannot start VMs here.".into()]
}

#[cfg(target_os = "linux")]
pub fn find_ovmf_code() -> Option<String> {
    let candidates = [
        "/usr/share/edk2/x64/OVMF_CODE.4m.fd",
        "/usr/share/edk2/x64/OVMF_CODE.fd",
        "/usr/share/OVMF/OVMF_CODE_4M.fd",
        "/usr/share/OVMF/OVMF_CODE.fd",
        "/usr/share/edk2-ovmf/x64/OVMF_CODE.fd",
        "/usr/share/qemu/ovmf-x86_64-code.bin",
        "/usr/share/qemu/edk2-x86_64-code.fd",
    ];
    candidates.iter().find(|p| std::path::Path::new(p).exists()).map(|s| s.to_string())
}

#[cfg(target_os = "linux")]
pub fn find_ovmf_vars() -> Option<String> {
    let candidates = [
        "/usr/share/edk2/x64/OVMF_VARS.4m.fd",
        "/usr/share/edk2/x64/OVMF_VARS.fd",
        "/usr/share/OVMF/OVMF_VARS_4M.fd",
        "/usr/share/OVMF/OVMF_VARS.fd",
        "/usr/share/edk2-ovmf/x64/OVMF_VARS.fd",
        "/usr/share/qemu/ovmf-x86_64-vars.bin",
        "/usr/share/qemu/edk2-i386-vars.fd",
    ];
    candidates.iter().find(|p| std::path::Path::new(p).exists()).map(|s| s.to_string())
}
