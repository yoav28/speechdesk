use rusqlite::types::Value;
use rusqlite::{params, params_from_iter, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

const DB_FILE_NAME: &str = "history.sqlite3";
const LEGACY_HISTORY_FILE_NAME: &str = "history.json";

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct HistoryRecord {
    pub id: String,
    pub text: String,
    pub app_name: Option<String>,
    pub created_at: i64,
    pub pinned: bool,
    pub tags: Vec<String>,
}

#[derive(Debug, Deserialize)]
pub struct HistoryAddPayload {
    pub id: String,
    pub text: String,
    pub app_name: Option<String>,
    pub created_at: i64,
    pub pinned: Option<bool>,
    pub tags: Option<Vec<String>>,
}

#[derive(Debug, Deserialize)]
pub struct HistoryQueryPayload {
    pub search: Option<String>,
    pub limit: Option<i64>,
    pub offset: Option<i64>,
    pub pinned_only: Option<bool>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct HistorySettings {
    pub retention_days: i64,
    pub max_items: i64,
}

#[derive(Debug, Deserialize)]
struct LegacyHistoryItem {
    id: String,
    text: String,
    timestamp: i64,
    #[serde(rename = "appName")]
    app_name: Option<String>,
}

#[tauri::command]
pub fn history_add(app: AppHandle, payload: HistoryAddPayload) -> Result<(), String> {
    with_connection(&app, |conn| {
        let text = payload.text.trim().to_string();
        let tags = sanitize_tags(payload.tags.unwrap_or_default());
        let tags_json = serde_json::to_string(&tags).map_err(|err| err.to_string())?;

        conn.execute(
            "INSERT OR REPLACE INTO history_items (id, text, app_name, created_at, pinned, tags_json)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                payload.id,
                text,
                normalize_optional_string(payload.app_name),
                payload.created_at,
                if payload.pinned.unwrap_or(false) { 1 } else { 0 },
                tags_json
            ],
        )
        .map_err(|err| err.to_string())?;

        apply_retention(conn)
    })
}

#[tauri::command]
pub fn history_query(
    app: AppHandle,
    payload: Option<HistoryQueryPayload>,
) -> Result<Vec<HistoryRecord>, String> {
    with_connection(&app, |conn| {
        let payload = payload.unwrap_or(HistoryQueryPayload {
            search: None,
            limit: None,
            offset: None,
            pinned_only: None,
        });

        let mut sql = String::from(
            "SELECT id, text, app_name, created_at, pinned, tags_json FROM history_items",
        );

        let mut clauses: Vec<String> = Vec::new();
        let mut values: Vec<Value> = Vec::new();

        let search_text = normalize_optional_string(payload.search);
        if let Some(search) = search_text {
            clauses.push(
                "(LOWER(text) LIKE ? OR LOWER(COALESCE(app_name, '')) LIKE ? OR LOWER(tags_json) LIKE ?)"
                    .to_string(),
            );
            let pattern = format!("%{}%", search.to_lowercase());
            values.push(Value::Text(pattern.clone()));
            values.push(Value::Text(pattern.clone()));
            values.push(Value::Text(pattern));
        }

        if payload.pinned_only.unwrap_or(false) {
            clauses.push("pinned = 1".to_string());
        }

        if !clauses.is_empty() {
            sql.push_str(" WHERE ");
            sql.push_str(&clauses.join(" AND "));
        }

        sql.push_str(" ORDER BY pinned DESC, created_at DESC");
        sql.push_str(" LIMIT ? OFFSET ?");

        let limit = payload.limit.unwrap_or(500).clamp(1, 5000);
        let offset = payload.offset.unwrap_or(0).max(0);
        values.push(Value::Integer(limit));
        values.push(Value::Integer(offset));

        let mut statement = conn.prepare(&sql).map_err(|err| err.to_string())?;
        let rows = statement
            .query_map(params_from_iter(values), |row| {
                let tags_json: String = row.get(5)?;
                let tags: Vec<String> = serde_json::from_str(&tags_json).unwrap_or_default();

                Ok(HistoryRecord {
                    id: row.get(0)?,
                    text: row.get(1)?,
                    app_name: row.get(2)?,
                    created_at: row.get(3)?,
                    pinned: row.get::<_, i64>(4)? == 1,
                    tags,
                })
            })
            .map_err(|err| err.to_string())?;

        let mut history = Vec::new();
        for row in rows {
            history.push(row.map_err(|err| err.to_string())?);
        }

        Ok(history)
    })
}

#[tauri::command]
pub fn history_delete(app: AppHandle, id: String) -> Result<(), String> {
    with_connection(&app, |conn| {
        conn.execute("DELETE FROM history_items WHERE id = ?1", params![id])
            .map_err(|err| err.to_string())?;
        Ok(())
    })
}

#[tauri::command]
pub fn history_clear(app: AppHandle) -> Result<(), String> {
    with_connection(&app, |conn| {
        conn.execute("DELETE FROM history_items", params![])
            .map_err(|err| err.to_string())?;
        Ok(())
    })
}

#[tauri::command]
pub fn history_set_pinned(app: AppHandle, id: String, pinned: bool) -> Result<(), String> {
    with_connection(&app, |conn| {
        conn.execute(
            "UPDATE history_items SET pinned = ?1 WHERE id = ?2",
            params![if pinned { 1 } else { 0 }, id],
        )
        .map_err(|err| err.to_string())?;
        Ok(())
    })
}

#[tauri::command]
pub fn history_set_tags(app: AppHandle, id: String, tags: Vec<String>) -> Result<(), String> {
    with_connection(&app, |conn| {
        let tags_json =
            serde_json::to_string(&sanitize_tags(tags)).map_err(|err| err.to_string())?;
        conn.execute(
            "UPDATE history_items SET tags_json = ?1 WHERE id = ?2",
            params![tags_json, id],
        )
        .map_err(|err| err.to_string())?;
        Ok(())
    })
}

#[tauri::command]
pub fn history_get_settings(app: AppHandle) -> Result<HistorySettings, String> {
    with_connection(&app, |conn| get_settings(conn))
}

#[tauri::command]
pub fn history_set_settings(app: AppHandle, settings: HistorySettings) -> Result<(), String> {
    with_connection(&app, |conn| {
        let normalized = HistorySettings {
            retention_days: settings.retention_days.max(0),
            max_items: settings.max_items.max(0),
        };

        conn.execute(
            "UPDATE history_settings SET retention_days = ?1, max_items = ?2 WHERE id = 1",
            params![normalized.retention_days, normalized.max_items],
        )
        .map_err(|err| err.to_string())?;

        apply_retention(conn)
    })
}

fn with_connection<T>(
    app: &AppHandle,
    work: impl FnOnce(&Connection) -> Result<T, String>,
) -> Result<T, String> {
    let db_path = resolve_history_db_path(app)?;
    let connection = Connection::open(db_path).map_err(|err| err.to_string())?;
    init_schema(&connection)?;
    migrate_legacy_history_if_needed(app, &connection)?;
    work(&connection)
}

pub(crate) fn resolve_history_db_path(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|err| format!("failed to resolve app data directory: {err}"))?;

    std::fs::create_dir_all(&app_data_dir)
        .map_err(|err| format!("failed to create app data directory: {err}"))?;

    Ok(app_data_dir.join(DB_FILE_NAME))
}

fn init_schema(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS history_items (
            id TEXT PRIMARY KEY,
            text TEXT NOT NULL,
            app_name TEXT,
            created_at INTEGER NOT NULL,
            pinned INTEGER NOT NULL DEFAULT 0,
            tags_json TEXT NOT NULL DEFAULT '[]'
        );

        CREATE INDEX IF NOT EXISTS idx_history_created_at ON history_items(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_history_pinned_created ON history_items(pinned DESC, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_history_app_name ON history_items(app_name);

        CREATE TABLE IF NOT EXISTS history_settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            retention_days INTEGER NOT NULL DEFAULT 0,
            max_items INTEGER NOT NULL DEFAULT 0
        );

        INSERT OR IGNORE INTO history_settings (id, retention_days, max_items)
        VALUES (1, 0, 0);
        ",
    )
    .map_err(|err| err.to_string())?;

    Ok(())
}

fn migrate_legacy_history_if_needed(app: &AppHandle, conn: &Connection) -> Result<(), String> {
    let existing_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM history_items", params![], |row| {
            row.get(0)
        })
        .map_err(|err| err.to_string())?;
    if existing_count > 0 {
        return Ok(());
    }

    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|err| format!("failed to resolve app data directory: {err}"))?;
    let legacy_path = app_data_dir.join(LEGACY_HISTORY_FILE_NAME);
    if !legacy_path.exists() {
        return Ok(());
    }

    let content = std::fs::read_to_string(legacy_path).map_err(|err| err.to_string())?;
    let parsed: Vec<LegacyHistoryItem> = serde_json::from_str(&content).unwrap_or_default();
    if parsed.is_empty() {
        return Ok(());
    }

    let tx = conn
        .unchecked_transaction()
        .map_err(|err| err.to_string())?;
    {
        let mut statement = tx
            .prepare(
                "INSERT OR IGNORE INTO history_items (id, text, app_name, created_at, pinned, tags_json)
                 VALUES (?1, ?2, ?3, ?4, 0, '[]')",
            )
            .map_err(|err| err.to_string())?;

        for item in parsed {
            statement
                .execute(params![
                    item.id,
                    item.text,
                    normalize_optional_string(item.app_name),
                    item.timestamp
                ])
                .map_err(|err| err.to_string())?;
        }
    }
    tx.commit().map_err(|err| err.to_string())?;
    Ok(())
}

fn get_settings(conn: &Connection) -> Result<HistorySettings, String> {
    let settings = conn
        .query_row(
            "SELECT retention_days, max_items FROM history_settings WHERE id = 1",
            params![],
            |row| {
                Ok(HistorySettings {
                    retention_days: row.get(0)?,
                    max_items: row.get(1)?,
                })
            },
        )
        .optional()
        .map_err(|err| err.to_string())?;

    Ok(settings.unwrap_or(HistorySettings {
        retention_days: 0,
        max_items: 0,
    }))
}

fn apply_retention(conn: &Connection) -> Result<(), String> {
    let settings = get_settings(conn)?;
    let now_millis = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|err| err.to_string())?
        .as_millis() as i64;

    if settings.retention_days > 0 {
        let min_created_at = now_millis - (settings.retention_days * 86_400_000);
        conn.execute(
            "DELETE FROM history_items WHERE pinned = 0 AND created_at < ?1",
            params![min_created_at],
        )
        .map_err(|err| err.to_string())?;
    }

    if settings.max_items > 0 {
        conn.execute(
            "
            DELETE FROM history_items
            WHERE pinned = 0
              AND id IN (
                SELECT id FROM history_items
                ORDER BY pinned DESC, created_at DESC
                LIMIT -1 OFFSET ?1
              )
            ",
            params![settings.max_items],
        )
        .map_err(|err| err.to_string())?;
    }

    Ok(())
}

fn normalize_optional_string(value: Option<String>) -> Option<String> {
    value
        .map(|item| item.trim().to_string())
        .filter(|item| !item.is_empty())
}

fn sanitize_tags(tags: Vec<String>) -> Vec<String> {
    let mut seen = std::collections::HashSet::new();
    let mut next = Vec::new();

    for tag in tags {
        let clean = tag.trim();
        if clean.is_empty() {
            continue;
        }

        let normalized = clean.to_lowercase();
        if !seen.insert(normalized) {
            continue;
        }

        next.push(clean.to_string());
        if next.len() >= 20 {
            break;
        }
    }

    next
}
