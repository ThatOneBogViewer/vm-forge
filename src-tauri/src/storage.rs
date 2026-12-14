use crate::models::{VmConfig, VmState};
use anyhow::{anyhow, Result};
use std::fs;
use std::path::{Path, PathBuf};

pub fn data_dir() -> PathBuf {
    dirs::data_local_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("vm-forge")
}

pub fn vms_dir() -> PathBuf { data_dir().join("vms") }
pub fn disks_dir() -> PathBuf { data_dir().join("disks") }
pub fn isos_dir() -> PathBuf { data_dir().join("isos") }
pub fn tpm_dir() -> PathBuf { data_dir().join("tpm") }

pub fn ensure_dirs() -> Result<()> {
    for d in [data_dir(), vms_dir(), disks_dir(), isos_dir(), tpm_dir()] {
        fs::create_dir_all(d)?;
    }
    Ok(())
}

fn vm_path(id: &str) -> PathBuf {
    vms_dir().join(format!("{}.json", id))
}

pub fn load_vms() -> Vec<VmConfig> {
    let mut out = Vec::new();
    let dir = vms_dir();
    if let Ok(entries) = fs::read_dir(dir) {
        for e in entries.flatten() {
            let p = e.path();
            if p.extension().and_then(|s| s.to_str()) == Some("json") {
                if let Ok(s) = fs::read_to_string(&p) {
                    if let Ok(vm) = serde_json::from_str::<VmConfig>(&s) {
                        out.push(vm);
                    }
                }
            }
        }
    }
    out.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    out
}

pub fn save_vm(vm: &VmConfig) -> Result<()> {
    ensure_dirs()?;
    let p = vm_path(&vm.id);
    let s = serde_json::to_string_pretty(vm)?;
    fs::write(p, s)?;
    Ok(())
}

pub fn delete_vm(id: &str) -> Result<()> {
    let p = vm_path(id);
    if p.exists() {
        // also remove disk if inside our disks dir
        if let Ok(s) = fs::read_to_string(&p) {
            if let Ok(vm) = serde_json::from_str::<VmConfig>(&s) {
                let disk = PathBuf::from(&vm.disk_path);
                if disk.starts_with(disks_dir()) && disk.exists() {
                    let _ = fs::remove_file(disk);
                }
                // remove tpm state
                let tpm = tpm_dir().join(&vm.id);
                if tpm.exists() { let _ = fs::remove_dir_all(tpm); }
            }
        }
        fs::remove_file(p)?;
    }
    Ok(())
}

pub fn get_vm(id: &str) -> Result<VmConfig> {
    let p = vm_path(id);
    let s = fs::read_to_string(&p).map_err(|_| anyhow!("VM not found: {}", id))?;
    let vm: VmConfig = serde_json::from_str(&s)?;
    Ok(vm)
}
