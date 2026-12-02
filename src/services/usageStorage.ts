import {BaseDirectory, exists, mkdir, readTextFile, writeTextFile} from "@tauri-apps/plugin-fs";
import {SttProviderId} from "../stt/types";
import {UsageSession} from "../types";
import {isTauriRuntime} from "../runtime/isTauri";


const APP_DATA_DIRECTORY = BaseDirectory.AppData;
const STORAGE_FILE_NAME = "usage_sessions.json";
const STORAGE_KEY = "speechdesk.usage_sessions.json";
const USAGE_RETENTION_MONTHS = 3;

const ensureAppDataDirectory = async () => {
	if (!isTauriRuntime()) {
		return;
	}

	if (!await exists("", {baseDir: APP_DATA_DIRECTORY})) {
		await mkdir("", {baseDir: APP_DATA_DIRECTORY});
	}
};

const readStoredText = async (): Promise<string | undefined> => {
	if (isTauriRuntime()) {
		if (!await exists(STORAGE_FILE_NAME, {baseDir: APP_DATA_DIRECTORY})) {
			return undefined;
		}

		return await readTextFile(STORAGE_FILE_NAME, {baseDir: APP_DATA_DIRECTORY});
	}

	try {
		const value = window.localStorage.getItem(STORAGE_KEY);
		return value ?? undefined;
	}
	catch {
		return undefined;
	}
};

const writeStoredText = (value: string) => {
	if (isTauriRuntime()) {
		ensureAppDataDirectory().then(() => writeTextFile(STORAGE_FILE_NAME, value, {baseDir: APP_DATA_DIRECTORY})).catch((error) => {
			console.error("Failed to write usage sessions:", error);
		});
		return;
	}

	try {
		window.localStorage.setItem(STORAGE_KEY, value);
	}
	catch {
		// localStorage may be unavailable in restricted environments.
	}
};

export const saveUsageSessions = (sessions: UsageSession[]) => {
	writeStoredText(JSON.stringify(pruneUsageSessions(sessions, Date.now())));
};

export const loadUsageSessions = async (): Promise<UsageSession[]> => {
	try {
		const content = await readStoredText();
		const parsed = JSON.parse(content || "[]");
		if (!Array.isArray(parsed)) {
			return [];
		}

		const sessions = parsed.map((session) => parseUsageSession(session)).filter((session): session is UsageSession => Boolean(session));
		const retainedSessions = pruneUsageSessions(sessions, Date.now());
		if (retainedSessions.length !== parsed.length) {
			writeStoredText(JSON.stringify(retainedSessions));
		}

		return retainedSessions;
	}
	catch (error) {
		console.error("Failed to load usage sessions:", error);
		return [];
	}
};

const parseUsageSession = (value: unknown): UsageSession | null => {
	if (!value || typeof value !== "object") {
		return null;
	}

	const candidate = value as {
		id?: unknown; startedAt?: unknown; endedAt?: unknown; durationMs?: unknown; provider?: unknown; apiName?: unknown;
	};
	const provider = parseProvider(candidate.provider);
	const id = typeof candidate.id === "string" ? candidate.id.trim() : "";
	const startedAt = normalizeTimestamp(candidate.startedAt);
	const endedAt = normalizeTimestamp(candidate.endedAt);
	const durationMs = normalizeTimestamp(candidate.durationMs);
	const apiName = typeof candidate.apiName === "string" && candidate.apiName.trim() ? candidate.apiName.trim() : undefined;

	if (!provider || !id || !Number.isFinite(startedAt) || !Number.isFinite(endedAt) || !Number.isFinite(durationMs)) {
		return null;
	}

	if (durationMs <= 0 || endedAt < startedAt) {
		return null;
	}

	return {
		id, startedAt, endedAt, durationMs, provider, apiName,
	};
};

const parseProvider = (value: unknown): SttProviderId | null => {
	if (value === "speechmatics" || value === "system") {
		return value;
	}

	return null;
};

const normalizeTimestamp = (value: unknown): number => {
	if (typeof value !== "number" || !Number.isFinite(value)) {
		return Number.NaN;
	}

	return Math.round(value);
};

const pruneUsageSessions = (sessions: UsageSession[], now: number): UsageSession[] => {
	const cutoff = getUsageRetentionCutoff(now);
	return sessions.filter((session) => session.endedAt >= cutoff);
};

const getUsageRetentionCutoff = (now: number): number => {
	const cutoff = new Date(now);
	cutoff.setMonth(cutoff.getMonth() - USAGE_RETENTION_MONTHS);
	return cutoff.getTime();
};
