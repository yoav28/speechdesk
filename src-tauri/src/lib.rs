use enigo::{Direction::Click, Enigo, Key, Keyboard, Settings};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use tauri::{LogicalSize, Manager};

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
compile_error!("SpeechDesk supports only macOS and Windows.");

mod history_store;

const NORMAL_WINDOW_SCALE: f64 = 0.7;
const NORMAL_MIN_WIDTH: f64 = 960.0;
const NORMAL_MIN_HEIGHT: f64 = 620.0;
const NORMAL_FALLBACK_WIDTH: f64 = 1180.0;
const NORMAL_FALLBACK_HEIGHT: f64 = 720.0;
const SPEECHMATICS_BROKER_TOKEN_PATH: &str = "/v1/speechmatics/realtime-token";
const SPEECHMATICS_BROKER_SESSION_USAGE_PATH: &str = "/v1/speechmatics/session-usage";
pub(crate) const MAIN_WINDOW_LABEL: &str = "SpeechDesk";

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct SpeechmaticsBrokerTokenResponse {
    token: String,
    key_name: Option<String>,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct SpeechmaticsSessionUsagePayload {
    key_name: String,
    duration_ms: u64,
}

#[derive(Deserialize)]
struct BrokerErrorResponse {
    error: Option<String>,
    message: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SpeechmaticsSetupStatus {
    configured: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemSpeechSetupStatus {
    available: bool,
    reason: Option<String>,
}

#[tauri::command]
fn write_text(text: &str) -> Result<(), String> {
    let mut enigo = Enigo::new(&Settings::default())
        .map_err(|error| format!("Failed to initialize text injection: {error}"))?;

    enigo
        .text(text)
        .map_err(|error| format!("Failed to write text: {error}"))
}

#[tauri::command]
fn write_space() -> Result<(), String> {
    let mut enigo = Enigo::new(&Settings::default())
        .map_err(|error| format!("Failed to initialize text injection: {error}"))?;

    enigo
        .key(Key::Space, Click)
        .map_err(|error| format!("Failed to write space: {error}"))
}

#[derive(Serialize)]
struct ActiveAppInfo {
    app_id: Option<String>,
    process_name: String,
    window_title: Option<String>,
}

#[tauri::command]
fn get_active_app() -> Result<ActiveAppInfo, String> {
    #[cfg(target_os = "macos")]
    {
        return get_active_app_macos().ok_or_else(|| "failed to read active app".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        let active = active_win_pos_rs::get_active_window()
            .map_err(|_| "failed to read active app".to_string())?;
        let app_id = path_to_app_id(&active.process_path);
        let process_name = if !active.app_name.is_empty() {
            active.app_name
        } else {
            active
                .process_path
                .file_stem()
                .map(|stem| stem.to_string_lossy().to_string())
                .unwrap_or_else(|| "unknown".to_string())
        };
        let window_title = if active.title.is_empty() {
            None
        } else {
            Some(active.title)
        };

        Ok(ActiveAppInfo {
            app_id,
            process_name,
            window_title,
        })
    }
}

#[tauri::command]
fn get_active_window_title() -> Option<String> {
    #[cfg(target_os = "macos")]
    {
        return get_active_window_title_macos();
    }

    #[cfg(target_os = "windows")]
    {
        let active = active_win_pos_rs::get_active_window().ok()?;
        if active.title.trim().is_empty() {
            return None;
        }

        return Some(active.title);
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        None
    }
}

#[tauri::command]
fn export_text_file(path: String, content: String) -> Result<(), String> {
    std::fs::write(&path, content).map_err(|e| format!("failed to export file '{}': {e}", path))
}

#[tauri::command]
fn get_speechmatics_setup_status() -> SpeechmaticsSetupStatus {
    SpeechmaticsSetupStatus {
        configured: read_speechmatics_broker_url().is_some()
            && read_env_value("SPEECHDESK_APP_SECRET").is_some(),
    }
}

#[tauri::command]
fn get_system_speech_setup_status() -> SystemSpeechSetupStatus {
    #[cfg(target_os = "macos")]
    {
        let available = std::env::current_exe()
            .ok()
            .map(|path| is_macos_app_bundle_executable(&path))
            .unwrap_or(false);

        let reason = if available {
            None
        } else {
            Some("Local speech requires running the bundled macOS app. The standalone debug executable used by `pnpm tauri:run` does not expose the required privacy metadata to macOS.".to_string())
        };

        return SystemSpeechSetupStatus { available, reason };
    }

    #[cfg(target_os = "windows")]
    {
        return SystemSpeechSetupStatus {
            available: true,
            reason: None,
        };
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        SystemSpeechSetupStatus {
            available: false,
            reason: Some("SpeechDesk supports only macOS and Windows.".to_string()),
        }
    }
}

#[tauri::command]
async fn fetch_speechmatics_realtime_token() -> Result<SpeechmaticsBrokerTokenResponse, String> {
    let broker_url = read_speechmatics_broker_url().ok_or_else(|| {
        "Cloud broker is not configured. Set SPEECHMATICS_BROKER_URL in your environment or .env file.".to_string()
    })?;
    let broker_url = reqwest::Url::parse(&broker_url)
        .map_err(|e| format!("Cloud broker URL is invalid. Update SPEECHMATICS_BROKER_URL in your environment or .env file. {e}"))?;
    let app_secret = read_env_value("SPEECHDESK_APP_SECRET").ok_or_else(|| {
        "Cloud broker secret is not configured. Set SPEECHDESK_APP_SECRET in your environment or .env file.".to_string()
    })?;

    let response = reqwest::Client::new()
        .post(broker_url)
        .header("x-whispr-app-secret", app_secret)
        .send()
        .await
        .map_err(|e| format!("failed to contact Cloud broker: {e}"))?;

    if !response.status().is_success() {
        let status = response.status();
        let payload = response.json::<BrokerErrorResponse>().await.ok();
        let message = match status.as_u16() {
            401 => "Cloud broker authentication failed.".to_string(),
            503 => "Cloud broker is temporarily unavailable.".to_string(),
            _ => "Cloud broker request failed.".to_string(),
        };

        let detail = payload
            .and_then(|value| value.message.or(value.error))
            .filter(|value| !value.trim().is_empty())
            .map(|value| format!(" {value}"))
            .unwrap_or_default();

        return Err(format!("{message} ({status}){detail}"));
    }

    let payload = response
        .json::<SpeechmaticsBrokerTokenResponse>()
        .await
        .map_err(|e| format!("failed to parse Cloud broker response: {e}"))?;

    if payload.token.trim().is_empty() {
        return Err("Cloud broker returned an empty realtime token.".to_string());
    }

    Ok(payload)
}

#[tauri::command]
async fn record_speechmatics_session_usage(
    payload: SpeechmaticsSessionUsagePayload,
) -> Result<(), String> {
    let broker_url = read_speechmatics_broker_usage_url().ok_or_else(|| {
        "Cloud broker is not configured. Set SPEECHMATICS_BROKER_URL in your environment or .env file.".to_string()
    })?;
    let broker_url = reqwest::Url::parse(&broker_url)
        .map_err(|e| format!("Cloud broker URL is invalid. Update SPEECHMATICS_BROKER_URL in your environment or .env file. {e}"))?;
    let app_secret = read_env_value("SPEECHDESK_APP_SECRET").ok_or_else(|| {
        "Cloud broker secret is not configured. Set SPEECHDESK_APP_SECRET in your environment or .env file.".to_string()
    })?;

    let response = reqwest::Client::new()
        .post(broker_url)
        .header("x-whispr-app-secret", app_secret)
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("failed to report Cloud session usage: {e}"))?;

    if !response.status().is_success() {
        let status = response.status();
        let payload = response.json::<BrokerErrorResponse>().await.ok();
        let detail = payload
            .and_then(|value| value.message.or(value.error))
            .filter(|value| !value.trim().is_empty())
            .map(|value| format!(" {value}"))
            .unwrap_or_default();

        return Err(format!(
            "Cloud session usage request failed. ({status}){detail}"
        ));
    }

    Ok(())
}

fn path_to_app_id(path: &Path) -> Option<String> {
    let value = path.to_string_lossy();
    if value.is_empty() {
        return None;
    }

    if value.contains(".app/") || value.ends_with(".app") {
        return path
            .file_stem()
            .map(|name| format!("app.{}", name.to_string_lossy().to_lowercase()));
    }

    path.file_stem()
        .map(|name| format!("proc.{}", name.to_string_lossy().to_lowercase()))
}

#[cfg(target_os = "macos")]
fn get_active_app_macos() -> Option<ActiveAppInfo> {
    use objc2_app_kit::NSWorkspace;

    let workspace = NSWorkspace::sharedWorkspace();
    let active_app = workspace.frontmostApplication()?;
    let executable_path = active_app
        .executableURL()
        .and_then(|url| url.to_file_path());

    let app_id = active_app
        .bundleIdentifier()
        .map(|value| value.to_string())
        .or_else(|| {
            executable_path
                .as_ref()
                .and_then(|path| path_to_app_id(path))
        });

    let process_name = active_app
        .localizedName()
        .map(|value| value.to_string())
        .filter(|value| !value.trim().is_empty())
        .or_else(|| {
            executable_path
                .as_ref()
                .and_then(|path| path_stem_to_string(path))
        })
        .unwrap_or_else(|| "unknown".to_string());

    Some(ActiveAppInfo {
        app_id,
        process_name,
        window_title: None,
    })
}

#[cfg(target_os = "macos")]
fn get_active_window_title_macos() -> Option<String> {
    use std::process::Command;

    let script = r#"
        tell application "System Events"
            set frontApp to first application process whose frontmost is true
            if not (exists front window of frontApp) then
                return ""
            end if

            return name of front window of frontApp
        end tell
    "#;

    let output = Command::new("osascript")
        .arg("-e")
        .arg(script)
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let value = String::from_utf8(output.stdout).ok()?;
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return None;
    }

    Some(trimmed.to_string())
}

#[cfg(target_os = "macos")]
fn path_stem_to_string(path: &Path) -> Option<String> {
    path.file_stem()
        .map(|name| name.to_string_lossy().to_string())
        .filter(|name| !name.is_empty())
}

fn read_speechmatics_broker_url() -> Option<String> {
    read_speechmatics_broker_url_for_path(SPEECHMATICS_BROKER_TOKEN_PATH)
}

fn read_speechmatics_broker_usage_url() -> Option<String> {
    read_speechmatics_broker_url_for_path(SPEECHMATICS_BROKER_SESSION_USAGE_PATH)
}

fn read_speechmatics_broker_url_for_path(path: &str) -> Option<String> {
    let value = read_env_value("SPEECHMATICS_BROKER_URL")?;
    Some(normalize_broker_url(&value, path))
}

fn normalize_broker_url(value: &str, path: &str) -> String {
    let trimmed = value.trim().trim_end_matches('/');
    let base_url = if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
        trimmed.to_string()
    } else {
        format!("https://{trimmed}")
    };

    let normalized_base =
        if let Some(prefix) = base_url.strip_suffix(SPEECHMATICS_BROKER_TOKEN_PATH) {
            prefix.trim_end_matches('/').to_string()
        } else if let Some(prefix) = base_url.strip_suffix(SPEECHMATICS_BROKER_SESSION_USAGE_PATH) {
            prefix.trim_end_matches('/').to_string()
        } else {
            base_url
        };

    if normalized_base.ends_with(path) {
        return normalized_base;
    }

    format!("{normalized_base}{path}")
}

fn normalize_env_value(value: &str) -> Option<String> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return None;
    }

    if (trimmed.starts_with('"') && trimmed.ends_with('"'))
        || (trimmed.starts_with('\'') && trimmed.ends_with('\''))
    {
        let inner = &trimmed[1..trimmed.len() - 1];
        if inner.trim().is_empty() {
            return None;
        }

        return Some(inner.to_string());
    }

    Some(trimmed.to_string())
}

#[cfg(target_os = "macos")]
fn is_macos_app_bundle_executable(path: &Path) -> bool {
    let value = path.to_string_lossy();
    value.contains(".app/Contents/MacOS/")
}

fn parse_env_line(line: &str) -> Option<(String, String)> {
    let trimmed = line.trim();
    if trimmed.is_empty() || trimmed.starts_with('#') {
        return None;
    }

    let assignment = trimmed.strip_prefix("export ").unwrap_or(trimmed);
    let (key, value) = assignment.split_once('=')?;
    let key = key.trim();
    if key.is_empty() {
        return None;
    }

    let value = normalize_env_value(value)?;
    Some((key.to_string(), value))
}

fn read_key_from_env_file(path: &Path, key: &str) -> Option<String> {
    let contents = std::fs::read_to_string(path).ok()?;
    for line in contents.lines() {
        let Some((found_key, found_value)) = parse_env_line(line) else {
            continue;
        };

        if found_key == key {
            return Some(found_value);
        }
    }

    None
}

fn env_file_candidates() -> Vec<PathBuf> {
    let mut candidates = Vec::new();

    if let Ok(cwd) = std::env::current_dir() {
        candidates.push(cwd.join(".env"));
        if let Some(parent) = cwd.parent() {
            candidates.push(parent.join(".env"));
        }
    }

    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            candidates.push(exe_dir.join(".env"));
            if let Some(parent) = exe_dir.parent() {
                candidates.push(parent.join(".env"));

                #[cfg(target_os = "macos")]
                if is_macos_app_bundle_executable(&exe_path) {
                    candidates.push(parent.join("Resources").join(".env"));
                    if let Some(bundle_dir) = parent.parent() {
                        candidates.push(bundle_dir.join(".env"));
                    }
                }
            }
        }
    }

    candidates
}

fn read_env_value(key: &str) -> Option<String> {
    if let Ok(value) = std::env::var(key) {
        if let Some(normalized) = normalize_env_value(&value) {
            return Some(normalized);
        }
    }

    for candidate in env_file_candidates() {
        if let Some(value) = read_key_from_env_file(&candidate, key) {
            return Some(value);
        }
    }

    None
}

fn round_size(value: f64) -> f64 {
    value.round().max(1.0)
}

fn apply_startup_window_size<R: tauri::Runtime>(app: &mut tauri::App<R>) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW_LABEL) else {
        return;
    };

    let monitor = window
        .primary_monitor()
        .ok()
        .flatten()
        .or_else(|| app.primary_monitor().ok().flatten());

    let (width, height) = if let Some(monitor) = monitor {
        let scale_factor = monitor.scale_factor();
        let width = round_size((monitor.size().width as f64 / scale_factor) * NORMAL_WINDOW_SCALE);
        let height =
            round_size((monitor.size().height as f64 / scale_factor) * NORMAL_WINDOW_SCALE);
        (width, height)
    } else {
        (NORMAL_FALLBACK_WIDTH, NORMAL_FALLBACK_HEIGHT)
    };

    let min_width = width.min(NORMAL_MIN_WIDTH);
    let min_height = height.min(NORMAL_MIN_HEIGHT);

    let _ = window.set_min_size(Some(LogicalSize::new(min_width, min_height)));
    let _ = window.set_size(LogicalSize::new(width, height));
    let _ = window.center();
    let _ = window.show();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            apply_startup_window_size(app);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            write_text,
            write_space,
            get_active_app,
            get_active_window_title,
            export_text_file,
            get_speechmatics_setup_status,
            get_system_speech_setup_status,
            fetch_speechmatics_realtime_token,
            record_speechmatics_session_usage,
            history_store::history_add,
            history_store::history_query,
            history_store::history_delete,
            history_store::history_clear,
            history_store::history_set_pinned,
            history_store::history_set_tags,
            history_store::history_get_settings,
            history_store::history_set_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while running SpeechDesk");
}
