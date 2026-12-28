//! Shared serializable types used between the Rust core and the Tauri IPC layer.
//!
//! Milestone M0 scope: application identity type for the `app_info` command.
//! Full domain models (evidence, samples, jobs) are specified in M1 and added there.

#![forbid(unsafe_code)]

use serde::{Deserialize, Serialize};

/// Runtime/application identity returned by the `app_info` Tauri command.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    /// Application package version.
    pub version: String,
    /// Rust target OS identifier (for example `windows`).
    pub platform: String,
    /// Rust target architecture identifier (for example `x86_64`).
    pub arch: String,
    /// Per-user application data directory, if the runtime resolved it.
    pub data_dir: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::AppInfo;

    #[test]
    fn app_info_serializes_camel_case_fields() {
        let info = AppInfo {
            version: "0.1.0".to_owned(),
            platform: "windows".to_owned(),
            arch: "x86_64".to_owned(),
            data_dir: None,
        };
        let json = serde_json::to_string(&info).expect("serialize AppInfo");
        assert!(json.contains("\"dataDir\":null"));
        assert!(json.contains("\"platform\":\"windows\""));
    }

    /// Regression: the IPC payload shape must stay stable (frontend `AppInfo` interface
    /// in `apps/desktop/src/lib/tauri.ts` mirrors this exact contract).
    #[test]
    fn app_info_round_trips_with_data_dir() {
        let info = AppInfo {
            version: "1.2.3".to_owned(),
            platform: "windows".to_owned(),
            arch: "x86_64".to_owned(),
            data_dir: Some("C:\\Users\\dev\\AppData\\Roaming\\dev.traceweave.app".to_owned()),
        };
        let json = serde_json::to_string(&info).expect("serialize");
        assert!(json.contains("\"version\":\"1.2.3\""));
        assert!(json.contains("\"dataDir\":\"C:\\\\Users"));
        let parsed: AppInfo = serde_json::from_str(&json).expect("deserialize");
        assert_eq!(parsed, info);
    }
}
