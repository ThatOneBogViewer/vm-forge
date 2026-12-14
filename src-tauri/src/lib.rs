mod commands;
mod gpu;
mod logger;
mod models;
mod os_catalog;
mod qemu;
mod setup;
mod storage;
mod system;

use commands::AppRuntime;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(AppRuntime::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_host_info,
            commands::get_prerequisites,
            commands::list_os_catalog,
            commands::list_vms,
            commands::get_vm,
            commands::list_gpus,
            commands::list_iommu_groups,
            commands::get_vfio_commands,
            commands::get_setup_script,
            commands::generate_setup_script,
            commands::get_logs,
            commands::log_event,
            commands::clear_logs,
            commands::create_vm,
            commands::delete_vm,
            commands::start_vm,
            commands::stop_vm,
            commands::get_vm_status,
            commands::list_running,
            commands::attach_iso,
            commands::open_data_dir,
            commands::download_os,
            commands::get_downloads,
            commands::get_iso_path,
            commands::open_path,
        ])
        .run(tauri::generate_context!())
        .expect("error while running VM Forge");
}

