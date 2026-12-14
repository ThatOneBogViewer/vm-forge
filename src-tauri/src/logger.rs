use crate::models::LogEntry;
use crate::storage;
use chrono::Utc;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::PathBuf;

const MAX_LINES: usize = 1200;

fn log_path() -> PathBuf {
    storage::data_dir().join("vm-forge.log")
}

pub fn init() {
    let _ = storage::ensure_dirs();
    let path = log_path();
    if !path.exists() {
        let _ = fs::write(&path, "");
    }
    append("info", "system", "VM Forge started");
}

pub fn append(level: &str, source: &str, message: &str) {
    let _ = storage::ensure_dirs();
    let entry = LogEntry {
        time: Utc::now().to_rfc3339(),
        level: normalize_level(level).to_string(),
        source: source.to_string(),
        message: message.replace(['\r', '\n'], " ").trim().to_string(),
    };

    let mut line = match serde_json::to_string(&entry) {
        Ok(s) => s,
        Err(_) => return,
    };
    line.push('\n');

    let path = log_path();
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&path) {
        let _ = file.write_all(line.as_bytes());
        let _ = file.flush();
    }

    // Keep the log bounded so it never grows without limit.
    if let Ok(content) = fs::read_to_string(&path) {
        let count = content.lines().count();
        if count > MAX_LINES {
            let keep = content.lines().skip(count - MAX_LINES).collect::<Vec<_>>().join("\n");
            let _ = fs::write(&path, format!("{}\n", keep));
        }
    }
}

pub fn read(limit: usize) -> Vec<LogEntry> {
    let content = match fs::read_to_string(log_path()) {
        Ok(s) => s,
        Err(_) => return Vec::new(),
    };

    let mut found: Vec<LogEntry> = content
        .lines()
        .rev()
        .take(limit.max(1))
        .filter_map(|line| serde_json::from_str::<LogEntry>(line).ok())
        .collect();
    found.reverse();
    found
}

pub fn clear() {
    let _ = storage::ensure_dirs();
    let _ = fs::write(log_path(), "");
}

fn normalize_level(level: &str) -> &str {
    match level.to_ascii_lowercase().as_str() {
        "warn" | "warning" => "warn",
        "error" | "err" => "error",
        "debug" => "debug",
        "success" | "ok" => "success",
        _ => "info",
    }
}
