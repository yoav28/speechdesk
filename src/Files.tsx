import {BaseDirectory, exists, mkdir, readTextFile, writeTextFile} from "@tauri-apps/plugin-fs";
import {SttProviderId} from "./stt/types.ts";
import {AppProfile, HistoryItem, HotkeyMode, ReplacementRule, SilenceAction, SilenceSensitivity} from "./types.tsx";
import {sanitizeReplacementRules} from "./text/replacements.ts";
import {isTauriRuntime} from "./runtime/isTauri.ts";


const path = BaseDirectory.AppData;
const getStorageKey = (name: string) => `speechdesk.${name}`;
type ThemeMode = "dark" | "light";

const createAppData = async () => {
	if (!isTauriRuntime()) {
		return;
	}

	if (!await exists("", {baseDir: path})) {
		await mkdir("", {baseDir: path});
	}
}

const readStoredText = async (name: string): Promise<string | undefined> => {
	if (isTauriRuntime()) {
		if (!await exists(name, {baseDir: path})) {
			return undefined;
		}

		return await readTextFile(name, {baseDir: path});
	}

	try {
		const value = window.localStorage.getItem(getStorageKey(name));
		return value ?? undefined;
	}
	catch {
		return undefined;
	}
}

const readStoredLocalText = (name: string): string | undefined => {
	try {
		const value = window.localStorage.getItem(getStorageKey(name));
		return value ?? undefined;
	}
	catch {
		return undefined;
	}
}

const writeStoredLocalText = (name: string, value: string) => {
	try {
		window.localStorage.setItem(getStorageKey(name), value);
	}
	catch {
		// localStorage may be unavailable in restricted environments.
	}
}

const buildProfileStorageKey = () => `profile_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const writeStoredText = (name: string, value: string) => {
	if (isTauriRuntime()) {
		createAppData().then(() => writeTextFile(name, value, {baseDir: path})).catch((error) => console.error(`Failed to write ${name}:`, error));
		return;
	}

	writeStoredLocalText(name, value);
}


export const saveLanguage = (language: string) => {
	writeStoredText("language.ini", language);
}


export const loadLanguage = async () => {
	const defaultLanguage = "en";
	const language = await readStoredText("language.ini");

	return language || defaultLanguage;
}


const parseStoredTheme = (value: string | undefined): ThemeMode | null => {
	if (!value) {
		return null;
	}

	if (value === "dark" || value === "light") {
		return value;
	}

	console.warn("Invalid theme found, reverting to default:", value);
	return null;
}

export const getSystemTheme = (): ThemeMode => {
	try {
		return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
	}
	catch {
		return "dark";
	}
}

export const saveTheme = (theme: ThemeMode) => {
	writeStoredLocalText("theme.ini", theme);
	writeStoredText("theme.ini", theme);
}


export const loadTheme = async (): Promise<ThemeMode> => {
	const defaultTheme = getSystemTheme();
	const storedTheme = parseStoredTheme(await readStoredText("theme.ini"));
	if (storedTheme) {
		return storedTheme;
	}

	const mirroredTheme = parseStoredTheme(readStoredLocalText("theme.ini"));
	if (mirroredTheme) {
		return mirroredTheme;
	}

	return defaultTheme;
}

export const saveProvider = (provider: SttProviderId) => {
	writeStoredText("provider.ini", provider);
}

export const loadProvider = async (): Promise<SttProviderId> => {
	const defaultProvider: SttProviderId = "system";
	const provider = await readStoredText("provider.ini");
	if (!provider) {
		return defaultProvider;
	}

	if (provider === "gladia") {
		return "speechmatics";
	}

	if (provider !== "speechmatics" && provider !== "system") {
		console.warn("Invalid provider found, reverting to default:", provider);
		return defaultProvider;
	}

	return provider;
}

export const saveMicrophoneDeviceId = (deviceId: string | null) => {
	writeStoredText("microphone_device_id.ini", deviceId || "");
}

export const loadMicrophoneDeviceId = async (): Promise<string | null> => {
	const deviceId = await readStoredText("microphone_device_id.ini");
	const normalized = deviceId?.trim();
	return normalized ? normalized : null;
}

export const saveConfidenceHighlight = (enabled: boolean) => {
	writeStoredText("confidence_highlight.ini", String(enabled));
}

export const loadConfidenceHighlight = async (): Promise<boolean> => {
	const defaultEnabled = false;
	const value = await readStoredText("confidence_highlight.ini");
	if (value === undefined) {
		return defaultEnabled;
	}

	return value === "true";
}

export const saveHistoryEnabled = (enabled: boolean) => {
	writeStoredText("history_enabled.ini", String(enabled));
}

export const loadHistoryEnabled = async (): Promise<boolean> => {
	const value = await readStoredText("history_enabled.ini");
	return value !== "false";
}

export const saveClearHistoryOnExit = (enabled: boolean) => {
	writeStoredText("clear_history_on_exit.ini", String(enabled));
}

export const loadClearHistoryOnExit = async (): Promise<boolean> => {
	const value = await readStoredText("clear_history_on_exit.ini");
	return value === "true";
}

export const saveProfiles = (profiles: AppProfile[]) => {
	writeStoredText("profiles.json", JSON.stringify(profiles));
}

export const loadProfiles = async (): Promise<AppProfile[]> => {
	try {
		const content = await readStoredText("profiles.json");
		const parsed = JSON.parse(content || "[]");
		if (!Array.isArray(parsed)) {
			return [];
		}

		return parsed.map((profile) => parseLoadedProfile(profile)).filter((profile): profile is AppProfile => Boolean(profile));
	}
	catch (error) {
		console.error("Failed to load profiles:", error);
		return [];
	}
}

const parseLoadedProfile = (value: unknown): AppProfile | null => {
	if (!value || typeof value !== "object") {
		return null;
	}

	const candidate = value as {
		key?: unknown; label?: unknown; provider?: unknown; language?: unknown; inkMode?: unknown; confidenceHighlight?: unknown; privateMode?: unknown;
		systemFallbackEnabled?: unknown; matcher?: unknown;
	};

	const matcher = parseMatcher(candidate.matcher, candidate.key);
	if (!matcher) {
		return null;
	}

	const storageKey = typeof candidate.key === "string" && candidate.key.trim() ? candidate.key.trim() : buildProfileStorageKey();
	const label = typeof candidate.label === "string" && candidate.label.trim() ? candidate.label.trim() : matcher.appKey;

	return {
		key: storageKey, label, matcher,
		provider: candidate.provider === "speechmatics" ? "speechmatics" : "system",
		language: typeof candidate.language === "string" && candidate.language.trim() ? candidate.language : "en", inkMode: Boolean(candidate.inkMode),
		confidenceHighlight: Boolean(candidate.confidenceHighlight), privateMode: Boolean(candidate.privateMode), systemFallbackEnabled: candidate.systemFallbackEnabled !== false,
	};
}

const parseMatcher = (value: unknown, fallbackKey: unknown): AppProfile["matcher"] | null => {
	let appKey = "";
	let titleContains = "";

	if (value && typeof value === "object") {
		const matcher = value as { appKey?: unknown; titleContains?: unknown };
		if (typeof matcher.appKey === "string") {
			appKey = matcher.appKey.trim();
		}

		if (typeof matcher.titleContains === "string") {
			titleContains = matcher.titleContains.trim();
		}
	}

	if (!appKey && typeof fallbackKey === "string") {
		appKey = fallbackKey.trim();
	}

	if (!appKey) {
		return null;
	}

	return {
		appKey, titleContains: titleContains || undefined,
	};
}

export const saveHotkey = (hotkey: string) => {
	writeStoredText("hotkey.ini", hotkey);
}

export const loadHotkey = async (): Promise<string> => {
	const defaultHotkey = "Alt+Shift+S";
	const hotkey = await readStoredText("hotkey.ini");
	return hotkey || defaultHotkey;
}

export const saveWriteModeHotkey = (hotkey: string) => {
	writeStoredText("write_mode_hotkey.ini", hotkey);
}

export const loadWriteModeHotkey = async (): Promise<string> => {
	const defaultHotkey = "Alt+Shift+W";
	const hotkey = await readStoredText("write_mode_hotkey.ini");
	return hotkey || defaultHotkey;
}

export const savePauseResumeHotkey = (hotkey: string) => {
	writeStoredText("pause_resume_hotkey.ini", hotkey);
}

export const loadPauseResumeHotkey = async (): Promise<string> => {
	const defaultHotkey = "Alt+Shift+P";
	const hotkey = await readStoredText("pause_resume_hotkey.ini");
	return hotkey || defaultHotkey;
}

export const saveHotkeyMode = (mode: HotkeyMode) => {
	writeStoredText("hotkey_mode.ini", mode);
}

export const loadHotkeyMode = async (): Promise<HotkeyMode> => {
	const defaultMode: HotkeyMode = "toggle";
	const value = await readStoredText("hotkey_mode.ini");
	if (value !== "toggle" && value !== "hold") {
		return defaultMode;
	}

	return value;
}

export const saveSilenceAction = (value: SilenceAction) => {
	writeStoredText("silence_action.ini", value);
}

export const loadSilenceAction = async (): Promise<SilenceAction> => {
	const defaultAction: SilenceAction = "pause";
	const value = await readStoredText("silence_action.ini");
	if (value === "off") {
		return "pause";
	}

	if (value !== "pause" && value !== "stop") {
		return defaultAction;
	}

	return value;
}

export const saveSilenceSeconds = (seconds: number) => {
	writeStoredText("silence_seconds.ini", String(seconds));
}

export const loadSilenceSeconds = async (): Promise<number> => {
	const defaultSeconds = 60;
	const value = Number(await readStoredText("silence_seconds.ini"));
	if (!Number.isFinite(value)) {
		return defaultSeconds;
	}

	return Math.max(5, Math.min(600, Math.round(value / 5) * 5));
}

export const saveSilenceSensitivity = (value: SilenceSensitivity) => {
	writeStoredText("silence_sensitivity.ini", value);
}

export const loadSilenceSensitivity = async (): Promise<SilenceSensitivity> => {
	const defaultSensitivity: SilenceSensitivity = "high";
	const value = await readStoredText("silence_sensitivity.ini");
	if (value === "relaxed") {
		return "low";
	}

	if (value === "balanced") {
		return "medium";
	}

	if (value === "aggressive") {
		return "high";
	}

	if (value !== "low" && value !== "medium" && value !== "high") {
		return defaultSensitivity;
	}

	return value;
}

export const savePrivateMode = (enabled: boolean) => {
	writeStoredText("private_mode.ini", String(enabled));
}

export const loadPrivateMode = async (): Promise<boolean> => {
	const value = await readStoredText("private_mode.ini");
	return value === "true";
}

export const saveSystemFallbackEnabled = (enabled: boolean) => {
	writeStoredText("system_fallback.ini", String(enabled));
}

export const loadSystemFallbackEnabled = async (): Promise<boolean> => {
	const value = await readStoredText("system_fallback.ini");
	if (value !== undefined) {
		return value !== "false";
	}

	const legacy = await readStoredText("offline_fallback.ini");
	if (legacy !== undefined) {
		return legacy !== "false";
	}

	return true;
}

export const saveOfflineFallbackEnabled = (enabled: boolean) => {
	saveSystemFallbackEnabled(enabled);
}

export const loadOfflineFallbackEnabled = async (): Promise<boolean> => {
	return loadSystemFallbackEnabled();
}

export const saveHistory = (history: HistoryItem[]) => {
	writeStoredText("history.json", JSON.stringify(history));
}

export const loadHistory = async (): Promise<HistoryItem[]> => {
	try {
		const content = await readStoredText("history.json");
		return JSON.parse(content || "[]");
	}
	catch (e) {
		console.error("Failed to load history:", e);
		return [];
	}
}

export const saveReplacementRules = (rules: ReplacementRule[]) => {
	writeStoredText("replacement_rules.json", JSON.stringify(rules));
}

export const loadReplacementRules = async (): Promise<ReplacementRule[]> => {
	try {
		const content = await readStoredText("replacement_rules.json");
		const parsed = JSON.parse(content || "[]");
		return sanitizeReplacementRules(parsed);
	}
	catch (error) {
		console.error("Failed to load replacement rules:", error);
		return [];
	}
}

export const saveReplacementRulesEnabled = (enabled: boolean) => {
	writeStoredText("replacement_rules_enabled.ini", String(enabled));
}

export const loadReplacementRulesEnabled = async (): Promise<boolean> => {
	const value = await readStoredText("replacement_rules_enabled.ini");
	return value !== "false";
}

export const saveOnboardingCompleted = (completed: boolean) => {
	writeStoredText("onboarding_completed.ini", String(completed));
}

export const loadOnboardingCompleted = async (): Promise<boolean> => {
	const value = await readStoredText("onboarding_completed.ini");
	return value === "true";
}
