use crate::models::*;
use crate::{gpu, os_catalog, qemu, storage, system};
use anyhow::Result;
use std::collections::HashMap;
use std::fs;
use std::io::Write;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};

pub struct RunningVm {
    pub child: std::process::Child,
    pub tpm_child: Option<std::process::Child>,
}

pub struct AppRuntime {
    pub running: Mutex<HashMap<String, RunningVm>>,
    pub downloads: Mutex<HashMap<String, DownloadProgress>>,
}

impl Default for AppRuntime {
    fn default() -> Self {
        Self {
            running: Mutex::new(HashMap::new()),
            downloads: Mutex::new(HashMap::new()),
        }
    }
}

/// Resolve PCI addresses to devices. On non-Linux hosts the PCI scan is empty,
/// so synthesize entries from the addresses the user typed. This keeps script
/// generation usable from a Windows management build.
fn devices_for_addresses(addresses: &[String]) -> Vec<PciDevice> {
    let mut selected: Vec<PciDevice> = gpu::scan_pci_devices()
        .into_iter()
        .filter(|d| addresses.contains(&d.address))
        .collect();

    for addr in addresses {
        if selected.iter().any(|d| d.address == *addr) {
            continue;
        }
        let is_audio = addr.trim_end().ends_with(".1");
        selected.push(PciDevice {
            address: addr.trim().to_string(),
            vendor_id: "0000".into(),
            device_id: "0000".into(),
            vendor_name: "Manual entry".into(),
            device_name: if is_audio {
                format!("Audio function at {}", addr)
            } else {
                format!("GPU at {}", addr)
            },
            class: if is_audio { "HD Audio".into() } else { "VGA Controller".into() },
            iommu_group: "unknown".into(),
            driver: None,
            is_gpu: !is_audio,
            is_audio,
        });
    }
    selected
}

fn log(level: &str, source: &str, message: &str) {
    crate::logger::append(level, source, message);
}

#[tauri::command]
pub fn get_host_info() -> HostInfo {
    system::detect_host()
}

#[tauri::command]
pub fn get_prerequisites() -> Vec<String> {
    system::check_prerequisites()
}

#[tauri::command]
pub fn list_os_catalog() -> Vec<OsProfile> {
    os_catalog::catalog()
}

#[tauri::command]
pub fn list_vms() -> Vec<VmConfig> {
    storage::load_vms()
}

#[tauri::command]
pub fn get_vm(id: String) -> Result<VmConfig, String> {
    storage::get_vm(&id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_gpus() -> Vec<PciDevice> {
    gpu::scan_gpus()
}

#[tauri::command]
pub fn list_iommu_groups() -> Vec<IommuGroup> {
    gpu::gpu_groups()
}

#[tauri::command]
pub fn get_vfio_commands(gpu_addresses: Vec<String>) -> Result<(Vec<String>, String), String> {
    let selected = devices_for_addresses(&gpu_addresses);
    if selected.is_empty() { return Err("No matching devices found".into()); }
    let cmds = gpu::build_vfio_bind_commands(&selected);
    let snippet = gpu::build_vfio_boot_snippet(&selected);
    log("info", "gpu", &format!("Generated VFIO commands for {}", gpu_addresses.join(", ")));
    Ok((cmds, snippet))
}

#[tauri::command]
pub fn create_vm(req: CreateVmRequest) -> Result<VmConfig, String> {
    storage::ensure_dirs().map_err(|e| e.to_string())?;
    let profile = os_catalog::find_profile(&req.os_id).ok_or_else(|| "Unknown OS profile".to_string())?;

    let id = uuid::Uuid::new_v4().to_string();
    let disk_path = storage::disks_dir().join(format!("{}.qcow2", id));
    qemu::create_disk(&disk_path, req.disk_gb).map_err(|e| e.to_string())?;

    let iso_path = if let Some(custom) = req.custom_iso {
        if !custom.is_empty() { Some(custom) } else { None }
    } else {
        // check if already downloaded
        if let Some(name) = &profile.iso_name {
            let p = storage::isos_dir().join(name);
            if p.exists() { Some(p.to_string_lossy().to_string()) } else { None }
        } else { None }
    };

    let os = profile.clone();
    // honor TPM/secure boot needs from profile
    let uefi = true; // default to UEFI for modern OSes
    let tpm = os.needs_tpm;
    let secure_boot = os.needs_secure_boot;

    let vm = VmConfig {
        id,
        name: req.name,
        os,
        cpus: req.cpus,
        memory_mb: req.memory_mb,
        disk_gb: req.disk_gb,
        disk_path: disk_path.to_string_lossy().to_string(),
        iso_path,
        gpu_passthrough: req.gpu_passthrough,
        network: req.network.unwrap_or_default(),
        uefi,
        secure_boot,
        tpm,
        created_at: chrono::Utc::now().to_rfc3339(),
        last_run: None,
    };
    storage::save_vm(&vm).map_err(|e| {
        log("error", "vm", &format!("Failed to create '{}': {}", vm.name, e));
        e.to_string()
    })?;
    log("success", "vm", &format!("Created VM '{}' ({}) with {} vCPU / {} MB / {} GB", vm.name, vm.os.name, vm.cpus, vm.memory_mb, vm.disk_gb));
    Ok(vm)
}

#[tauri::command]
pub fn delete_vm(id: String, state: State<'_, AppRuntime>) -> Result<(), String> {
    // stop if running
    {
        let mut running = state.running.lock().map_err(|e| e.to_string())?;
        if let Some(mut proc) = running.remove(&id) {
            let _ = qemu::stop_child(&mut proc.child);
            if let Some(mut t) = proc.tpm_child { let _ = qemu::stop_child(&mut t); }
        }
    }
    storage::delete_vm(&id).map_err(|e| e.to_string())?;
    log("warn", "vm", &format!("Deleted VM {}", id));
    Ok(())
}

#[tauri::command]
pub fn start_vm(id: String, install: bool, state: State<'_, AppRuntime>) -> Result<VmConfig, String> {
    let mut vm = storage::get_vm(&id).map_err(|e| e.to_string())?;
    {
        let running = state.running.lock().map_err(|e| e.to_string())?;
        if running.contains_key(&id) {
            return Err("VM is already running".into());
        }
    }
    // if install requested but no iso, error
    if install && vm.iso_path.as_ref().map(|s| s.is_empty()).unwrap_or(true) {
        return Err("No ISO attached. Download the OS or select a custom ISO first.".into());
    }
    let (child, tpm_child) = qemu::start_vm(&vm, install).map_err(|e| {
        log("error", "vm", &format!("Failed to start '{}': {}", vm.name, e));
        e.to_string()
    })?;
    {
        let mut running = state.running.lock().map_err(|e| e.to_string())?;
        running.insert(id.clone(), RunningVm { child, tpm_child });
    }
    vm.last_run = Some(chrono::Utc::now().to_rfc3339());
    storage::save_vm(&vm).map_err(|e| e.to_string())?;
    log("success", "vm", &format!("Started '{}'{}", vm.name, if install { " from ISO" } else { "" }));
    Ok(vm)
}

#[tauri::command]
pub fn stop_vm(id: String, state: State<'_, AppRuntime>) -> Result<(), String> {
    let mut running = state.running.lock().map_err(|e| e.to_string())?;
    if let Some(mut proc) = running.remove(&id) {
        qemu::stop_child(&mut proc.child).map_err(|e| e.to_string())?;
        if let Some(mut t) = proc.tpm_child { let _ = qemu::stop_child(&mut t); }
        log("info", "vm", &format!("Stopped VM {}", id));
        Ok(())
    } else {
        Err("VM is not running".into())
    }
}

#[tauri::command]
pub fn get_vm_status(id: String, state: State<'_, AppRuntime>) -> String {
    let mut running = match state.running.lock() {
        Ok(r) => r,
        Err(_) => return "error".into(),
    };
    if let Some(proc) = running.get_mut(&id) {
        match proc.child.try_wait() {
            Ok(Some(_)) => {
                // exited
                // clean up tpm
                if let Some(mut t) = proc.tpm_child.take() { let _ = qemu::stop_child(&mut t); }
                running.remove(&id);
                "stopped".into()
            }
            Ok(None) => "running".into(),
            Err(_) => "error".into(),
        }
    } else {
        "stopped".into()
    }
}

#[tauri::command]
pub fn list_running(state: State<'_, AppRuntime>) -> Vec<String> {
    let mut running = match state.running.lock() {
        Ok(r) => r,
        Err(_) => return Vec::new(),
    };
    // Drop processes that have already exited so the UI never shows stale state.
    running.retain(|_, v| v.child.try_wait().map(|s| s.is_none()).unwrap_or(false));
    running.keys().cloned().collect()
}

#[tauri::command]
pub fn attach_iso(vm_id: String, iso_path: String) -> Result<VmConfig, String> {
    let mut vm = storage::get_vm(&vm_id).map_err(|e| e.to_string())?;
    vm.iso_path = Some(iso_path);
    storage::save_vm(&vm).map_err(|e| e.to_string())?;
    Ok(vm)
}

#[tauri::command]
pub fn open_data_dir() -> Result<String, String> {
    let p = storage::data_dir();
    std::fs::create_dir_all(&p).map_err(|e| e.to_string())?;
    Ok(p.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn download_os(app: AppHandle, os_id: String) -> Result<String, String> {
    let profile = os_catalog::find_profile(&os_id).ok_or_else(|| "Unknown OS profile".to_string())?;
    let url = profile.iso_url.ok_or_else(|| "This OS has no direct download URL. Use a custom ISO.".to_string())?;
    let name = profile.iso_name.unwrap_or_else(|| format!("{}.iso", os_id));
    storage::ensure_dirs().map_err(|e| e.to_string())?;
    let dest = storage::isos_dir().join(&name);

    if dest.exists() {
        return Ok(dest.to_string_lossy().to_string());
    }

    let id = os_id.clone();
    {
        let state = app.state::<AppRuntime>();
        let mut dl = state.downloads.lock().map_err(|e| e.to_string())?;
        dl.insert(id.clone(), DownloadProgress {
            id: id.clone(),
            name: profile.name.clone(),
            downloaded: 0,
            total: None,
            status: "downloading".into(),
            path: None,
            error: None,
        });
    }
    let _ = app.emit("download-progress", serde_json::json!({"id": id, "status": "downloading", "downloaded": 0}));

    let client = reqwest::Client::builder()
        .user_agent("VM-Forge/0.1")
        .redirect(reqwest::redirect::Policy::limited(10))
        .build()
        .map_err(|e| e.to_string())?;

    let resp = client.get(&url).send().await.map_err(|e| {
        let state = app.state::<AppRuntime>();
        if let Ok(mut dl) = state.downloads.lock() {
            if let Some(p) = dl.get_mut(&id) { p.status = "error".into(); p.error = Some(e.to_string()); }
        }
        let _ = app.emit("download-progress", serde_json::json!({"id": id, "status":"error","error": e.to_string()}));
        e.to_string()
    })?;

    if !resp.status().is_success() {
        let msg = format!("Download failed: HTTP {}", resp.status());
        let state = app.state::<AppRuntime>();
        if let Ok(mut dl) = state.downloads.lock() {
            if let Some(p) = dl.get_mut(&id) { p.status = "error".into(); p.error = Some(msg.clone()); }
        }
        let _ = app.emit("download-progress", serde_json::json!({"id": id, "status":"error","error": msg}));
        return Err(msg);
    }

    let total = resp.content_length();
    let tmp = dest.with_extension("iso.part");
    let mut file = fs::File::create(&tmp).map_err(|e| e.to_string())?;
    let mut downloaded: u64 = 0;
    let mut stream = resp.bytes_stream();
    use futures_util::StreamExt;
    while let Some(chunk) = stream.next().await {
        let chunk = match chunk {
            Ok(c) => c,
            Err(e) => {
                let _ = fs::remove_file(&tmp);
                if let Ok(mut dl) = app.state::<AppRuntime>().downloads.lock() {
                    if let Some(p) = dl.get_mut(&id) { p.status = "error".into(); p.error = Some(e.to_string()); }
                }
                let _ = app.emit("download-progress", serde_json::json!({"id": id, "status":"error","error": e.to_string()}));
                return Err(e.to_string());
            }
        };
        file.write_all(&chunk).map_err(|e| e.to_string())?;
        downloaded += chunk.len() as u64;
        if downloaded % (1024 * 1024 * 4) < chunk.len() as u64 {
            if let Ok(mut dl) = app.state::<AppRuntime>().downloads.lock() {
                if let Some(p) = dl.get_mut(&id) { p.downloaded = downloaded; p.total = total; }
            }
            let _ = app.emit("download-progress", serde_json::json!({"id": id, "status":"downloading","downloaded": downloaded, "total": total}));
        }
    }
    file.flush().map_err(|e| e.to_string())?;
    drop(file);
    fs::rename(&tmp, &dest).map_err(|e| e.to_string())?;

    {
        if let Ok(mut dl) = app.state::<AppRuntime>().downloads.lock() {
            if let Some(p) = dl.get_mut(&id) {
                p.downloaded = downloaded; p.total = total; p.status = "done".into();
                p.path = Some(dest.to_string_lossy().to_string());
            }
        }
    }
    let _ = app.emit("download-progress", serde_json::json!({"id": id, "status":"done","downloaded": downloaded, "total": total, "path": dest.to_string_lossy().to_string()}));
    log("success", "download", &format!("Downloaded {} ({})", name, dest.to_string_lossy()));
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
pub fn get_downloads(state: State<'_, AppRuntime>) -> Vec<DownloadProgress> {
    state.downloads.lock().map(|d| d.values().cloned().collect()).unwrap_or_default()
}

#[tauri::command]
pub fn get_iso_path(os_id: String) -> Option<String> {
    let profile = os_catalog::find_profile(&os_id)?;
    let name = profile.iso_name?;
    let p = storage::isos_dir().join(name);
    if p.exists() { Some(p.to_string_lossy().to_string()) } else { None }
}


// Extra command: generate setup script
#[tauri::command]
pub fn get_setup_script(gpu_addresses: Vec<String>) -> String {
    let devices = devices_for_addresses(&gpu_addresses);
    let script = crate::setup::build_full_setup_script(&gpu_addresses, &devices);
    log("info", "setup", "Generated standard VFIO setup script");
    script
}

#[tauri::command]
pub fn generate_setup_script(options: SetupOptions) -> String {
    let devices = devices_for_addresses(&options.gpu_addresses);
    let script = crate::setup::build_setup_script(&options.gpu_addresses, &devices, &options);
    log(
        "info",
        "assistant",
        &format!(
            "Generated setup script: qemu={} ovmf={} swtpm={} vfio={} libvirt={} bridge={}",
            options.install_qemu,
            options.install_ovmf,
            options.install_swtpm,
            options.install_vfio,
            options.install_libvirt,
            options.configure_bridge
        ),
    );
    script
}

#[tauri::command]
pub fn get_logs(limit: Option<usize>) -> Vec<LogEntry> {
    crate::logger::read(limit.unwrap_or(250))
}

#[tauri::command]
pub fn log_event(level: String, source: String, message: String) {
    log(&level, &source, &message);
}

#[tauri::command]
pub fn clear_logs() {
    crate::logger::clear();
    log("info", "system", "Log cleared");
}

use std::process::Command;

#[tauri::command]
pub fn open_path(path: String) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open").arg(&path).spawn().map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "windows")]
    {
        Command::new("explorer").arg(&path).spawn().map_err(|e| e.to_string())?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open").arg(&path).spawn().map_err(|e| e.to_string())?;
    }
    Ok(())
}

