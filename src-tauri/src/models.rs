use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum VmState {
    Stopped,
    Running,
    Paused,
    Installing,
    Error,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VmConfig {
    pub id: String,
    pub name: String,
    pub os: OsProfile,
    pub cpus: u32,
    pub memory_mb: u32,
    pub disk_gb: u32,
    pub disk_path: String,
    pub iso_path: Option<String>,
    pub gpu_passthrough: Option<GpuPassthrough>,
    pub network: NetworkConfig,
    pub uefi: bool,
    pub secure_boot: bool,
    pub tpm: bool,
    pub created_at: String,
    pub last_run: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OsProfile {
    pub id: String,
    pub name: String,
    pub family: OsFamily,
    pub version: String,
    pub iso_url: Option<String>,
    pub iso_name: Option<String>,
    pub unattended: bool,
    pub default_disk_gb: u32,
    pub default_ram_mb: u32,
    pub needs_tpm: bool,
    pub needs_secure_boot: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum OsFamily {
    Windows,
    Linux,
    Other,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GpuPassthrough {
    pub gpu_ids: Vec<String>,          // PCI addresses like 0000:01:00.0
    pub audio_ids: Vec<String>,        // paired HDMI/USB audio functions
    pub iommu_group: Option<String>,
    pub use_vfio: bool,
    pub hide_vm: bool,                 // hide KVM hypervisor signature (helps some drivers)
    pub rom_file: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkConfig {
    pub mode: NetworkMode,
    pub bridge: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum NetworkMode {
    User,     // SLIRP/NAT (no setup)
    Bridge,   // bridged to host NIC
    None,
}

impl Default for NetworkConfig {
    fn default() -> Self {
        Self { mode: NetworkMode::User, bridge: None }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PciDevice {
    pub address: String,       // 0000:01:00.0
    pub vendor_id: String,
    pub device_id: String,
    pub vendor_name: String,
    pub device_name: String,
    pub class: String,         // VGA, 3D, Audio, etc.
    pub iommu_group: String,
    pub driver: Option<String>,
    pub is_gpu: bool,
    pub is_audio: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IommuGroup {
    pub id: String,
    pub devices: Vec<PciDevice>,
    pub suitable_for_passthrough: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HostInfo {
    pub os: String,
    pub kernel: String,
    pub cpu: String,
    pub cpu_cores: u32,
    pub memory_mb: u64,
    pub kvm_available: bool,
    pub iommu_enabled: bool,
    pub virtio_available: bool,
    pub qemu_version: Option<String>,
    pub libvirt_available: bool,
    pub is_linux: bool,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VmRuntime {
    pub id: String,
    pub state: VmState,
    pub pid: Option<u32>,
    pub vnc_port: Option<u16>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgress {
    pub id: String,
    pub name: String,
    pub downloaded: u64,
    pub total: Option<u64>,
    pub status: String, // downloading, done, error
    pub path: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateVmRequest {
    pub name: String,
    pub os_id: String,
    pub cpus: u32,
    pub memory_mb: u32,
    pub disk_gb: u32,
    pub gpu_passthrough: Option<GpuPassthrough>,
    pub network: Option<NetworkConfig>,
    pub custom_iso: Option<String>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    pub vms: Vec<VmConfig>,
    pub runtimes: HashMap<String, VmRuntime>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEntry {
    pub time: String,
    pub level: String,
    pub source: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SetupOptions {
    pub language: String,
    pub install_qemu: bool,
    pub install_ovmf: bool,
    pub install_swtpm: bool,
    pub install_vfio: bool,
    pub install_libvirt: bool,
    pub configure_bridge: bool,
    pub bridge_name: String,
    pub gpu_addresses: Vec<String>,
}

impl Default for SetupOptions {
    fn default() -> Self {
        Self {
            language: "en".into(),
            install_qemu: true,
            install_ovmf: true,
            install_swtpm: true,
            install_vfio: false,
            install_libvirt: true,
            configure_bridge: false,
            bridge_name: "br0".into(),
            gpu_addresses: Vec::new(),
        }
    }
}
