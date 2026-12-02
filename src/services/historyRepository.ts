import {invoke} from "@tauri-apps/api/core";
import {HistoryItem, HistoryQuery, HistorySettings} from "../types";
import {isTauriRuntime} from "../runtime/isTauri";


type HistoryRow = {
	id: string; text: string; app_name?: string | null; created_at: number; pinned: boolean; tags: string[];
};

type HistorySettingsRow = {
	retention_days: number; max_items: number;
};

export const historyRepository = {
	async add(item: HistoryItem): Promise<void> {
		if (!isTauriRuntime()) {
			return;
		}

		await invoke("history_add", {
			payload: {
				id: item.id, text: item.text, app_name: item.appName || null, created_at: item.timestamp, pinned: item.pinned, tags: item.tags,
			},
		});
	},

	async query(query?: HistoryQuery): Promise<HistoryItem[]> {
		if (!isTauriRuntime()) {
			return [];
		}

		const rows = await invoke<HistoryRow[]>("history_query", {
			payload: {
				search: query?.search || null, limit: query?.limit ?? null, offset: query?.offset ?? null, pinned_only: query?.pinnedOnly ?? null,
			},
		});

		return rows.map((row) => ({
			id: row.id, text: row.text, appName: row.app_name || undefined, timestamp: row.created_at, pinned: Boolean(row.pinned),
			tags: Array.isArray(row.tags) ? row.tags : [],
		}));
	},

	async delete(id: string): Promise<void> {
		if (!isTauriRuntime()) {
			return;
		}

		await invoke("history_delete", {id});
	},

	async clear(): Promise<void> {
		if (!isTauriRuntime()) {
			return;
		}

		await invoke("history_clear");
	},

	async setPinned(id: string, pinned: boolean): Promise<void> {
		if (!isTauriRuntime()) {
			return;
		}

		await invoke("history_set_pinned", {id, pinned});
	},

	async setTags(id: string, tags: string[]): Promise<void> {
		if (!isTauriRuntime()) {
			return;
		}

		await invoke("history_set_tags", {id, tags});
	},

	async getSettings(): Promise<HistorySettings> {
		if (!isTauriRuntime()) {
			return {
				retentionDays: 0, maxItems: 0,
			};
		}

		const row = await invoke<HistorySettingsRow>("history_get_settings");
		return {
			retentionDays: row.retention_days ?? 0, maxItems: row.max_items ?? 0,
		};
	},

	async setSettings(settings: HistorySettings): Promise<void> {
		if (!isTauriRuntime()) {
			return;
		}

		await invoke("history_set_settings", {
			settings: {
				retention_days: settings.retentionDays, max_items: settings.maxItems,
			},
		});
	},
};
