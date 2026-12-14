use crate::models::*;
#[cfg(target_os = "linux")]
use crate::storage;
#[cfg(target_os = "linux")]
use crate::system;
use anyhow::{anyhow, Result};
use std::path::Path;
use std::process::Child;
#[cfg(target_os = "linux")]
use std::process::{Command, Stdio};

#[allow(dead_code)]
pub struct VmProcess {
    pub child: Child,
    pub vnc_port: Option<u16>,
}

#[cfg(target_os = "linux")]
fn qemu_bin() -> String {
    "qemu-system-x86_64".to_string()
}

pub fn create_disk(path: &Path, size_gb: u32) -> Result<()> {
    if let Some(parent) = path.parent() { std::fs::create_dir_all(parent)?; }

    #[cfg(target_os = "linux")]
    {
        let status = Command::new("qemu-img")
            .args(["create", "-f", "qcow2", &path.to_string_lossy(), &format!("{}G", size_gb)])
            .stdout(Stdio::null())
            .status()?;
        if !status.success() { return Err(anyhow!("qemu-img create failed")); }
    }

    #[cfg(not(target_os = "linux"))]
    {
        // Non-Linux builds can manage VM configs and generate setup scripts, but
        // cannot execute KVM. Create a sparse placeholder so the wizard works;
        // a real QCOW2 disk is created when this config is used on a Linux host.
        let file = std::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(true)
            .open(path)?;
        file.set_len(size_gb as u64 * 1024 * 1024 * 1024)?;
    }

    Ok(())
}

#[cfg(target_os = "linux")]
pub fn build_args(vm: &VmConfig, for_install: bool) -> Result<Vec<String>> {
    let mut args: Vec<String> = Vec::new();

    // Machine
    let accel = if Path::new("/dev/kvm").exists() { "kvm" } else { "tcg" };
    args.push("-machine".into());
    args.push(format!("q35,accel={}", accel));

    // CPU
    args.push("-cpu".into());
    if accel == "kvm" {
        // host passthrough; hide kvm signature if GPU passthrough (helps NVIDIA Windows driver)
        if vm.gpu_passthrough.as_ref().map(|g| g.hide_vm && !g.gpu_ids.is_empty()).unwrap_or(false) {
            args.push("host,kvm=off,hv_vendor_id=vmforge123".into());
        } else {
            args.push("host".into());
        }
    } else {
        args.push("max".into());
    }
    args.push("-smp".into());
    args.push(format!("cores={},threads=1,sockets=1", vm.cpus.max(1)));
    args.push("-m".into());
    args.push(format!("{}M", vm.memory_mb.max(512)));

    // UEFI
    if vm.uefi {
        let code = system::find_ovmf_code().ok_or_else(|| anyhow!("OVMF_CODE firmware not found. Install edk2-ovmf/ovmf."))?;
        let vars_src = system::find_ovmf_vars().ok_or_else(|| anyhow!("OVMF_VARS firmware not found. Install edk2-ovmf/ovmf."))?;
        // per-VM writable vars copy
        let vm_dir = storage::vms_dir().join(&vm.id);
        std::fs::create_dir_all(&vm_dir)?;
        let vars_dst = vm_dir.join("OVMF_VARS.fd");
        if !vars_dst.exists() {
            std::fs::copy(&vars_src, &vars_dst)?;
        }
        args.push("-drive".into());
        args.push(format!("if=pflash,format=raw,readonly=on,file={}", code));
        args.push("-drive".into());
        args.push(format!("if=pflash,format=raw,file={}", vars_dst.to_string_lossy()));
    }

    // TPM for Windows 11
    if vm.tpm {
        let tpm_path = storage::tpm_dir().join(&vm.id);
        std::fs::create_dir_all(&tpm_path)?;
        let sock = tpm_path.join("swtpm-sock");
        // swtpm must be started separately; we record the sock path for launcher
        // Here we just add the chardev+device; actual swtpm spawn is done in start_vm.
        args.push("-chardev".into());
        args.push(format!("socket,id=chrtpm,path={}", sock.to_string_lossy()));
        args.push("-tpmdev".into());
        args.push("emulator,id=tpm0,chardev=chrtpm".into());
        args.push("-device".into());
        args.push("tpm-tis,tpmdev=tpm0".into());
    }

    // Disk
    args.push("-drive".into());
    args.push(format!("file={},format=qcow2,if=none,id=drive0,cache=writeback", vm.disk_path));
    // Use virtio-blk for Linux, sata for Windows (better compat without drivers during install)
    let use_virtio_disk = vm.os.family == OsFamily::Linux;
    if use_virtio_disk {
        args.push("-device".into());
        args.push("virtio-blk-pci,drive=drive0".into());
    } else {
        args.push("-device".into());
        args.push("ide-hd,drive=drive0,bus=ide.0".into());
    }

    // ISO (installer)
    if for_install {
        if let Some(iso) = &vm.iso_path {
            if !iso.is_empty() && Path::new(iso).exists() {
                args.push("-drive".into());
                args.push(format!("file={},media=cdrom,readonly=on", iso));
                args.push("-boot".into());
                args.push("once=d".into());
            }
        }
    } else {
        // attach iso if present (user may want it)
        if let Some(iso) = &vm.iso_path {
            if !iso.is_empty() && Path::new(iso).exists() {
                args.push("-drive".into());
                args.push(format!("file={},media=cdrom,readonly=on", iso));
            }
        }
    }

    // Network
    match vm.network.mode {
        NetworkMode::User => {
            args.push("-netdev".into());
            args.push("user,id=net0".into());
            args.push("-device".into());
            // virtio-net for linux, e1000e for windows compat
            let net_model = if vm.os.family == OsFamily::Linux { "virtio-net-pci" } else { "e1000e" };
            args.push(format!("{},netdev=net0", net_model));
        }
        NetworkMode::Bridge => {
            let br = vm.network.bridge.as_deref().unwrap_or("br0");
            args.push("-netdev".into());
            args.push(format!("bridge,id=net0,br={}", br));
            args.push("-device".into());
            let net_model = if vm.os.family == OsFamily::Linux { "virtio-net-pci" } else { "e1000e" };
            args.push(format!("{},netdev=net0", net_model));
        }
        NetworkMode::None => {}
    }

    // GPU passthrough
    let has_gpu = vm.gpu_passthrough.as_ref().map(|g| !g.gpu_ids.is_empty()).unwrap_or(false);
    if has_gpu {
        let g = vm.gpu_passthrough.as_ref().unwrap();
        // hide default display; output goes to physical GPU
        args.push("-vga".into());
        args.push("none".into());
        args.push("-nographic".into());
        // but keep a monitor on stdio? no, better use qmp/none. For usability add vnc as fallback? 
        // We'll skip nographic and instead use -display none so QEMU runs headless.
        // Actually: remove the nographic we just added and use display none.
        args.pop(); // nographic
        args.pop(); // -vga
        args.pop(); // none
        args.push("-display".into());
        args.push("none".into());
        args.push("-vga".into());
        args.push("none".into());

        for (i, addr) in g.gpu_ids.iter().enumerate() {
            args.push("-device".into());
            let mut opt = format!("vfio-pci,host={}", addr);
            if i == 0 { opt.push_str(",multifunction=on"); }
            if let Some(rom) = &g.rom_file {
                if !rom.is_empty() { opt.push_str(&format!(",romfile={}", rom)); }
            }
            args.push(opt);
        }
        for addr in &g.audio_ids {
            args.push("-device".into());
            args.push(format!("vfio-pci,host={}", addr));
        }
        // USB controller for input passthrough convenience (user can add usbhost later)
        args.push("-device".into());
        args.push("qemu-xhci,id=xhci".into());
    } else {
        // Virtual display
        args.push("-vga".into());
        args.push("virtio".into());
        args.push("-display".into());
        args.push("gtk,gl=off".into());
    }

    // Audio (basic)
    if !has_gpu {
        args.push("-device".into());
        args.push("ich9-intel-hda".into());
        args.push("-device".into());
        args.push("hda-duplex".into());
    }

    // USB tablet for better mouse in virt display
    args.push("-usb".into());
    args.push("-device".into());
    args.push("usb-tablet".into());

    // Misc
    args.push("-rtc".into());
    args.push("base=localtime".into());
    args.push("-name".into());
    args.push(format!("vmforge-{}", vm.name));

    Ok(args)
}

#[cfg(target_os = "linux")]
pub fn spawn_swtpm(vm: &VmConfig) -> Result<Child> {
    let tpm_path = storage::tpm_dir().join(&vm.id);
    std::fs::create_dir_all(&tpm_path)?;
    let sock = tpm_path.join("swtpm-sock");
    // remove stale socket
    let _ = std::fs::remove_file(&sock);
    let child = Command::new("swtpm")
        .args([
            "socket",
            "--tpmstate", &format!("dir={}", tpm_path.to_string_lossy()),
            "--ctrl", &format!("type=unixio,path={}", sock.to_string_lossy()),
            "--tpm2",
        ])
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|e| anyhow!("Failed to start swtpm (is it installed?): {}", e))?;
    // give it a moment to create socket
    std::thread::sleep(std::time::Duration::from_millis(300));
    Ok(child)
}

#[cfg(not(target_os = "linux"))]
pub fn start_vm(_vm: &VmConfig, _install: bool) -> Result<(Child, Option<Child>)> {
    Err(anyhow!(
        "VM execution requires a Linux host with KVM/QEMU. This build can manage configurations and generate setup scripts, but cannot start virtual machines here."
    ))
}

#[cfg(target_os = "linux")]
pub fn start_vm(vm: &VmConfig, install: bool) -> Result<(Child, Option<Child>)> {
    let mut tpm_child = None;
    if vm.tpm {
        tpm_child = Some(spawn_swtpm(vm)?);
    }

    let args = build_args(vm, install)?;
    let mut cmd = Command::new(qemu_bin());
    cmd.args(&args).stdout(Stdio::null());

    // Keep QEMU diagnostics in a log file instead of discarding them.
    let _ = std::fs::create_dir_all(storage::data_dir());
    let log_path = storage::data_dir().join(format!("qemu-{}.log", vm.id));
    match std::fs::File::create(&log_path) {
        Ok(f) => { cmd.stderr(Stdio::from(f)); }
        Err(_) => { cmd.stderr(Stdio::null()); }
    }

    let child = cmd
        .spawn()
        .map_err(|e| anyhow!("Failed to start QEMU (is qemu-system-x86_64 installed?): {}", e))?;

    Ok((child, tpm_child))
}

pub fn stop_child(child: &mut Child) -> Result<()> {
    let _ = child.kill();
    let _ = child.wait();
    Ok(())
}



