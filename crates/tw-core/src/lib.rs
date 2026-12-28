//! Tauri-independent analysis core for TraceWeave.
//!
//! Binary parsers, strings, entropy, diff, correlation, and timeline modules are
//! added in milestones M3+ per `docs/ROADMAP.md`. M0 provides application identity
//! construction used by the Tauri command layer so the IPC path is real end to end.

#![forbid(unsafe_code)]

use tw_types::AppInfo;

/// Build application runtime identity information.
pub fn collect_app_info(app_version: impl Into<String>, data_dir: Option<String>) -> AppInfo {
    AppInfo {
        version: app_version.into(),
        platform: std::env::consts::OS.to_owned(),
        arch: std::env::consts::ARCH.to_owned(),
        data_dir,
    }
}

#[cfg(test)]
mod tests {
    use super::collect_app_info;

    #[test]
    fn collect_app_info_populates_fields() {
        let info = collect_app_info("0.1.0", Some("C:\\trace weaver\\data".to_owned()));
        assert_eq!(info.version, "0.1.0");
        assert_eq!(info.platform, std::env::consts::OS);
        assert_eq!(info.arch, std::env::consts::ARCH);
        assert_eq!(info.data_dir.as_deref(), Some("C:\\trace weaver\\data"));
    }

    #[test]
    fn collect_app_info_allows_missing_data_dir() {
        let info = collect_app_info("0.1.0", None);
        assert_eq!(info.data_dir, None);
    }
}
