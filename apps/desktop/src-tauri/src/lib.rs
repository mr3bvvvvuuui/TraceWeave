//! Tauri 2 command registration and desktop runtime entry point.

use tauri::Manager;
use tw_types::AppInfo;

/// Return application/runtime identity information.
///
/// This command performs no external execution and no filesystem writes.
#[tauri::command]
fn app_info(app: tauri::AppHandle) -> AppInfo {
    let data_dir = app
        .path()
        .app_data_dir()
        .ok()
        .map(|path| path.to_string_lossy().into_owned());
    tw_core::collect_app_info(env!("CARGO_PKG_VERSION"), data_dir)
}

/// Start the TraceWeave desktop application.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![app_info])
        .run(tauri::generate_context!())
        .expect("failed to run TraceWeave desktop application");
}
