import {invoke} from "@tauri-apps/api/core";
import {getCurrentWindow} from "@tauri-apps/api/window";
import {createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState} from "react";
import {getSystemTheme, loadClearHistoryOnExit, loadConfidenceHighlight, loadHistory, loadHistoryEnabled, loadHotkey, loadHotkeyMode, loadLanguage, loadMicrophoneDeviceId, loadOnboardingCompleted, loadPauseResumeHotkey, loadPrivateMode, loadProfiles, loadProvider, loadReplacementRules, loadReplacementRulesEnabled, loadSilenceAction, loadSilenceSeconds, loadSilenceSensitivity, loadSystemFallbackEnabled, loadTheme, loadWriteModeHotkey, saveClearHistoryOnExit, saveConfidenceHighlight, saveHistory, saveHistoryEnabled, saveHotkey, saveHotkeyMode, saveLanguage, saveMicrophoneDeviceId, saveOnboardingCompleted, savePauseResumeHotkey, savePrivateMode, saveProfiles, saveProvider, saveReplacementRules, saveReplacementRulesEnabled, saveSilenceAction, saveSilenceSeconds, saveSilenceSensitivity, saveSystemFallbackEnabled, saveTheme, saveWriteModeHotkey,} from "../../Files.tsx";
import {getMicrophoneInitErrorMessage, refreshAudioDevices, requestRecordingMicrophoneAccess, stopMediaStream} from "../../audio/microphone";
import {useAudioRecorder} from "../../audio/recorder";
import {useAppProfiles} from "../../hooks/useAppProfiles";
import {useGlobalShortcut} from "../../hooks/useGlobalShortcut";
import {useSilenceDetector} from "../../hooks/useSilenceDetector";
import {useUsageTracking} from "../../hooks/useUsageTracking";
import {buildTranscriptText, useTranscription as useRealtimeTranscription} from "../../Speech";
import {historyRepository} from "../../services/historyRepository";
import {loadScreenshotState, type ScreenshotState} from "../../services/screenshotState.ts";
import {exportTranscript} from "../../services/exportTranscript";
import {DEFAULT_STT_PROVIDER, getProviderLanguages, isLanguageSupported} from "../../stt/provider";
import {getProviderDisplayName} from "../../stt/providerDisplay";
import {SpeechmaticsSessionAuth, SttProviderId} from "../../stt/types";
import {getSystemSpeechUnavailableMessage, isSystemSpeechRecognitionAvailable} from "../../stt/webSpeechClient";
import {ActiveAppInfo, AppProfile, Devices, ExportFormat, HistoryItem, HistorySettings, HotkeyMode, ReplacementRule, SilenceAction, SilenceSensitivity, TextType, UsageSession, UsageSummary,} from "../../types";
import {MAX_REPLACEMENT_RULES, parseRule} from "../../text/replacements";
import {getLanguageLabel, getLanguageOption, getProviderLabel, LanguageOption} from "./display";
import {isTauriRuntime} from "../../runtime/isTauri";
import {getCompactWindowMinSize, getCompactWindowSize, getNormalWindowSizing} from "./windowSizing";


type RecordingState = "idle" | "connecting" | "recording" | "paused" | "reconnecting" | "error";
type ViewMode = "normal" | "compact";

type ProviderOption = {
	id: SttProviderId; label: string;
};

type SpeechmaticsSetupStatus = {
	configured: boolean;
};

type SystemSpeechSetupStatus = {
	available: boolean; reason?: string;
};

type SetupDiagnosticStatus = "ready" | "checking" | "warning" | "error";

type SetupDiagnosticItem = {
	status: SetupDiagnosticStatus; summary: string;
};

type SetupDiagnostics = {
	checkedAt: number | null; isRunning: boolean; cloud: SetupDiagnosticItem; local: SetupDiagnosticItem; microphone: SetupDiagnosticItem;
};

type AppNotificationTone = "info" | "success" | "error";

export type AppNotification = {
	id: string;
	tone: AppNotificationTone;
	message: string;
	title?: string;
};

type TranscriptionContextType = {
	recordingState: RecordingState; statusLabel: string; isReady: boolean; errorMessage: string | null; fallbackReasonText: string | null;
	currentText: TextType; previewText: string; currentTranscript: string; language: string; languageLabel: string; languageOptions: LanguageOption[];
	setLanguage: (language: string) => void; provider: SttProviderId; preferredProvider: SttProviderId; providerLabel: string;
	providerOptions: ProviderOption[]; setProvider: (provider: SttProviderId) => void; writeMode: boolean; setWriteMode: (enabled: boolean) => void;
	confidenceHighlight: boolean; setConfidenceHighlight: (enabled: boolean) => void; devices: Devices; selectedMicrophone: string;
	setSelectedMicrophone: (deviceId: string) => void; targetApp: string | null; activeApp: ActiveAppInfo | null; viewMode: ViewMode;
	setViewMode: (mode: ViewMode) => void; startRecording: () => Promise<void>; stopRecording: () => Promise<void>; pauseRecording: () => Promise<void>;
	resumeRecording: () => Promise<void>; clearTranscript: () => void; copyTranscript: () => Promise<void>;
	exportText: (format: ExportFormat, text?: string) => Promise<void>; hotkey: string; setHotkey: (hotkey: string) => void; hotkeyMode: HotkeyMode;
	writeModeHotkey: string; setWriteModeHotkey: (hotkey: string) => void; pauseResumeHotkey: string; setPauseResumeHotkey: (hotkey: string) => void;
	hotkeyRegistrationErrors: {
		record: string | null; writeMode: string | null; pauseResume: string | null;
	};
	setHotkeyMode: (mode: HotkeyMode) => void; silenceAction: SilenceAction; setSilenceAction: (action: SilenceAction) => void; silenceSeconds: number;
	silenceSensitivity: SilenceSensitivity; setSilenceSensitivity: (value: SilenceSensitivity) => void; setSilenceSeconds: (value: number) => void; privateMode: boolean; setPrivateMode: (enabled: boolean) => void; systemFallbackEnabled: boolean;
	setSystemFallbackEnabled: (enabled: boolean) => void; replacementRulesEnabled: boolean; setReplacementRulesEnabled: (enabled: boolean) => void;
	replacementRules: ReplacementRule[]; addReplacementRule: (source: string, target: string, matchCase: boolean) => string | null;
	updateReplacementRule: (rule: ReplacementRule) => string | null; deleteReplacementRule: (id: string) => void; history: HistoryItem[];
	historyEnabled: boolean; setHistoryEnabled: (enabled: boolean) => void; clearHistoryOnExit: boolean; setClearHistoryOnExit: (enabled: boolean) => void;
	historySettings: HistorySettings; setHistorySettings: (settings: HistorySettings) => void; clearHistory: () => void;
	deleteHistoryItem: (id: string) => void; setHistoryItemPinned: (id: string, pinned: boolean) => void; usageSessions: UsageSession[];
	usageSummary: UsageSummary; clearUsageSessions: () => void; activeUsageStartedAt: number | null; activeUsageDurationMs: number;
	setHistoryItemTags: (id: string, tags: string[]) => void; profiles: AppProfile[]; saveProfileForActiveApp: (titleContains?: string) => string | null;
	deleteProfile: (key: string) => void; updateProfile: (key: string, updates: {
		label: string; titleContains?: string; provider: SttProviderId; language: string;
	}) => void; activeAppKey: string; activeAppWindowTitle?: string; theme: "light" | "dark";
	setTheme: (theme: "light" | "dark") => void; toggleTheme: () => void; zoom: number; zoomLevels: readonly number[]; setZoom: (zoom: number) => void;
	setupDiagnostics: SetupDiagnostics; runSetupDiagnostics: () => Promise<void>;
	showOnboarding: boolean; completeOnboarding: () => void; getLanguageLabel: (code: string) => string; getProviderLabel: (provider: SttProviderId) => string;
};

type ShellContextType = Pick<
	TranscriptionContextType,
	"viewMode" | "setViewMode" | "showOnboarding" | "completeOnboarding" | "theme" | "setTheme" | "toggleTheme" | "zoom" | "zoomLevels" | "setZoom"
>;

type UsageContextType = Pick<
	TranscriptionContextType,
	"usageSessions" | "usageSummary" | "activeUsageStartedAt" | "activeUsageDurationMs" | "clearUsageSessions"
>;

type HistoryContextType = {
	history: HistoryItem[];
	exportText: (format: ExportFormat, text?: string) => Promise<void>;
	copyText: (text: string, successMessage?: string) => Promise<boolean>;
	deleteHistoryItem: (id: string) => void;
	setHistoryItemPinned: (id: string, pinned: boolean) => void;
	setHistoryItemTags: (id: string, tags: string[]) => void;
	historyEnabled: boolean;
	setHistoryEnabled: (enabled: boolean) => void;
	clearHistoryOnExit: boolean;
	setClearHistoryOnExit: (enabled: boolean) => void;
	historySettings: HistorySettings;
	setHistorySettings: (settings: HistorySettings) => void;
	clearHistory: () => void;
};

type NotificationsContextType = {
	notifications: AppNotification[];
	dismissNotification: (id: string) => void;
};

const ZOOM_LEVELS = [50, 75, 90, 100, 110, 125] as const;
const DEFAULT_ZOOM = 100;
const ZOOM_STORAGE_KEY = "speechdesk.zoom";
const PROVIDER_OPTIONS: ProviderOption[] = [{id: "system", label: getProviderDisplayName("system")}, {
	id: "speechmatics", label: getProviderDisplayName("speechmatics")
},];

const TranscriptionContext = createContext<TranscriptionContextType | undefined>(undefined);
const TranscriptionShellContext = createContext<ShellContextType | undefined>(undefined);
const TranscriptionUsageContext = createContext<UsageContextType | undefined>(undefined);
const TranscriptionHistoryContext = createContext<HistoryContextType | undefined>(undefined);
const TranscriptionNotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

const getValidProfileLanguage = (provider: SttProviderId, language: string): string => {
	const supportedLanguages = getProviderLanguages(provider);
	if (supportedLanguages.includes(language)) {
		return language;
	}

	return supportedLanguages[0] || "en";
};

const suppressThemeTransitions = () => {
	document.documentElement.classList.add("theme-switching");
	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			document.documentElement.classList.remove("theme-switching");
		});
	});
};


export function TranscriptionProvider({children}: { children: ReactNode }) {
	const [devices, setDevices] = useState<Devices>({devices: [], selectedDevice: null});
	const [preferredMicrophoneDeviceId, setPreferredMicrophoneDeviceId] = useState<string | null>(null);
	const [deviceInitError, setDeviceInitError] = useState<string | null>(null);
	const [theme, setThemeState] = useState<"light" | "dark">(() => getSystemTheme());
	const [zoom, setZoomState] = useState<number>(DEFAULT_ZOOM);
	const [language, setLanguageState] = useState("en");
	const [confidenceHighlight, setConfidenceHighlightState] = useState(false);
	const [profiles, setProfiles] = useState<AppProfile[]>([]);
	const [history, setHistory] = useState<HistoryItem[]>([]);
	const historyRef = useRef<HistoryItem[]>([]);
	const [historyEnabled, setHistoryEnabledState] = useState(true);
	const [clearHistoryOnExit, setClearHistoryOnExitState] = useState(false);
	const [historySettings, setHistorySettingsState] = useState<HistorySettings>({retentionDays: 0, maxItems: 0});
	const historySettingsRef = useRef<HistorySettings>({retentionDays: 0, maxItems: 0});
	const [replacementRules, setReplacementRules] = useState<ReplacementRule[]>([]);
	const [replacementRulesEnabled, setReplacementRulesEnabledState] = useState(true);
	const [hotkey, setHotkeyState] = useState("Alt+Shift+S");
	const [writeModeHotkey, setWriteModeHotkeyState] = useState("Alt+Shift+W");
	const [pauseResumeHotkey, setPauseResumeHotkeyState] = useState("Alt+Shift+P");
	const [hotkeyMode, setHotkeyModeState] = useState<HotkeyMode>("toggle");
	const [silenceAction, setSilenceActionState] = useState<SilenceAction>("pause");
	const [silenceSensitivity, setSilenceSensitivityState] = useState<SilenceSensitivity>("high");
	const [silenceSeconds, setSilenceSecondsState] = useState<number>(60);
	const [privateMode, setPrivateModeState] = useState<boolean>(false);
	const [systemFallbackEnabled, setSystemFallbackEnabledState] = useState<boolean>(true);
	const [viewMode, setViewModeState] = useState<ViewMode>(() => {
		try {
			return window.localStorage.getItem("speechdesk.compactMode") === "true" ? "compact" : "normal";
		}
		catch {
			return "normal";
		}
	});
	const [activeProvider, setActiveProvider] = useState<SttProviderId>(DEFAULT_STT_PROVIDER);
	const [sessionProviderOverride, setSessionProviderOverride] = useState<SttProviderId | null>(null);
	const [isInitializing, setIsInitializing] = useState(true);
	const [showOnboarding, setShowOnboarding] = useState(false);
	const [manualError, setManualError] = useState<string | null>(null);
	const [isPaused, setIsPaused] = useState(false);
	const [systemRecordingActive, setSystemRecordingActive] = useState(false);
	const [speechmaticsSetupStatus, setSpeechmaticsSetupStatus] = useState<SpeechmaticsSetupStatus | null>(null);
	const [systemSpeechSetupStatus, setSystemSpeechSetupStatus] = useState<SystemSpeechSetupStatus | null>(null);
	const [isRunningSetupDiagnostics, setIsRunningSetupDiagnostics] = useState(false);
	const [setupDiagnosticsCheckedAt, setSetupDiagnosticsCheckedAt] = useState<number | null>(null);
	const [screenshotState, setScreenshotState] = useState<ScreenshotState | null>(null);
	const [cloudDiagnosticCheck, setCloudDiagnosticCheck] = useState<{ status: "idle" | "checking" | "ready" | "error"; message: string | null }>({
		status: "idle", message: null,
	});
	const [microphoneDiagnosticCheck, setMicrophoneDiagnosticCheck] = useState<{ status: "idle" | "checking" | "ready" | "error"; message: string | null }>({
		status: "idle", message: null,
	});
	const [notifications, setNotifications] = useState<AppNotification[]>([]);
	const notificationTimeoutsRef = useRef(new Map<string, number>());

	const previousConnectionStateRef = useRef<"idle" | "connecting" | "open" | "reconnecting" | "closed" | "error">("idle");
	const startInFlightRef = useRef(false);
	const stopInFlightRef = useRef(false);
	const pendingStartProviderRef = useRef<SttProviderId | null>(null);
	const pendingManualProviderRef = useRef<SttProviderId | null>(null);
	const pendingProfileRef = useRef<AppProfile | null>(null);

	const effectiveProvider = privateMode ? "system" : (sessionProviderOverride || activeProvider);

	const getSpeechmaticsAuth = useCallback(async () => {
		if (!isTauriRuntime()) {
			throw new Error(`${getProviderDisplayName("speechmatics")} is only available in the Tauri desktop app.`);
		}

		return invoke<SpeechmaticsSessionAuth>("fetch_speechmatics_realtime_token");
	}, []);

	const transcription = useRealtimeTranscription({
		provider: effectiveProvider, getSpeechmaticsAuth, replacementRules: replacementRulesEnabled ? replacementRules : [],
	});
	const {usageSessions, usageSummary, startUsageSession, endUsageSession, clearUsageSessions, activeUsageStartedAt, activeUsageDurationMs} = useUsageTracking();

	const {startRecording: startAudioRecording, isRecording, stopRecording: stopAudioRecording} = useAudioRecorder();
	const isSessionRecording = effectiveProvider === "system" ? systemRecordingActive : isRecording;

	const buildExportText = useCallback(() => {
		const snapshot = transcription.getSnapshot();
		return buildTranscriptText(snapshot.currentText, snapshot.previewText);
	}, [transcription.getSnapshot]);

	const dismissNotification = useCallback((id: string) => {
		const timeoutId = notificationTimeoutsRef.current.get(id);
		if (timeoutId) {
			window.clearTimeout(timeoutId);
			notificationTimeoutsRef.current.delete(id);
		}

		setNotifications((previous) => previous.filter((notification) => notification.id !== id));
	}, []);

	const notify = useCallback((notification: {
		tone?: AppNotificationTone;
		title?: string;
		message: string;
		durationMs?: number;
	}) => {
		const id = `notice_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
		const nextNotification: AppNotification = {
			id,
			tone: notification.tone || "info",
			title: notification.title,
			message: notification.message,
		};
		const durationMs = notification.durationMs ?? (nextNotification.tone === "error" ? 7000 : 4000);

		setNotifications((previous) => [...previous, nextNotification]);

		if (durationMs > 0) {
			const timeoutId = window.setTimeout(() => {
				dismissNotification(id);
			}, durationMs);
			notificationTimeoutsRef.current.set(id, timeoutId);
		}

		return id;
	}, [dismissNotification]);

	const copyText = useCallback(async (text: string, successMessage = "Copied to clipboard.") => {
		const trimmed = text.trim();
		if (!trimmed) {
			notify({
				message: "Nothing to copy yet.",
				tone: "info",
			});
			return false;
		}

		try {
			await navigator.clipboard.writeText(trimmed);
			notify({
				message: successMessage,
				tone: "success",
			});
			return true;
		}
		catch (error) {
			console.error("Failed to copy text:", error);
			notify({
				message: "Copy failed. Check clipboard permissions and try again.",
				tone: "error",
				title: "Clipboard unavailable",
			});
			return false;
		}
	}, [notify]);

	const applyDeferredProfileSettings = useCallback((profile: AppProfile) => {
		setActiveProvider(profile.provider);
		setSessionProviderOverride(null);
		setLanguageState(getValidProfileLanguage(profile.provider, profile.language));
		setPrivateModeState(profile.privateMode);
		setSystemFallbackEnabledState(profile.systemFallbackEnabled);
	}, []);

	const applyProfile = useCallback((profile: AppProfile) => {
		transcription.setInkMode(profile.inkMode);
		setConfidenceHighlightState(profile.confidenceHighlight);

		if (pendingManualProviderRef.current) {
			return;
		}

		if (startInFlightRef.current || isPaused || isSessionRecording || transcription.connectionState === "connecting" || transcription.connectionState === "reconnecting") {
			pendingProfileRef.current = profile;
			return;
		}

		pendingProfileRef.current = null;
		applyDeferredProfileSettings(profile);
	}, [applyDeferredProfileSettings, isPaused, isSessionRecording, transcription.connectionState, transcription.setInkMode]);

	const {activeApp} = useAppProfiles({
		profiles, onApplyProfile: applyProfile, activeAppOverride: screenshotState?.activeApp ?? null,
	});

	const activeAppKey = activeApp?.app_id || activeApp?.process_name || "";
	const activeAppWindowTitle = activeApp?.window_title || undefined;

	const refreshHistory = useCallback(async () => {
		try {
			const rows = isTauriRuntime() ? await historyRepository.query({limit: 5000}) : await loadHistory();
			historyRef.current = rows;
			setHistory(rows);
		}
		catch (error) {
			console.error("Failed to load history:", error);
		}
	}, []);

	const refreshHistorySettings = useCallback(async () => {
		try {
			const nextSettings = await historyRepository.getSettings();
			historySettingsRef.current = nextSettings;
			setHistorySettingsState(nextSettings);
		}
		catch (error) {
			console.error("Failed to load history settings:", error);
		}
	}, []);

	useEffect(() => {
		let cancelled = false;

		const initialize = async () => {
			try {
					const [loadedLanguage, loadedConfidenceHighlight, loadedProfiles, loadedTheme, loadedProvider, loadedPreferredMicrophoneDeviceId, loadedHotkey, loadedWriteModeHotkey, loadedPauseResumeHotkey, loadedHotkeyMode, loadedReplacementRules, loadedReplacementRulesEnabled, loadedSilenceAction, loadedSilenceSensitivity, loadedSilenceSeconds, loadedPrivateMode, loadedSystemFallbackEnabled, loadedHistoryEnabled, loadedClearHistoryOnExit, onboardingCompleted, loadedScreenshotState, loadedSpeechmaticsSetupStatus, loadedSystemSpeechSetupStatus,] = await Promise.all([loadLanguage(), loadConfidenceHighlight(), loadProfiles(), loadTheme(), loadProvider(), loadMicrophoneDeviceId(), loadHotkey(), loadWriteModeHotkey(), loadPauseResumeHotkey(), loadHotkeyMode(), loadReplacementRules(), loadReplacementRulesEnabled(), loadSilenceAction(), loadSilenceSensitivity(), loadSilenceSeconds(), loadPrivateMode(), loadSystemFallbackEnabled(), loadHistoryEnabled(), loadClearHistoryOnExit(), loadOnboardingCompleted(), loadScreenshotState(), isTauriRuntime() ? invoke<SpeechmaticsSetupStatus>("get_speechmatics_setup_status").catch((error) => {
					console.warn("Failed to read Cloud setup status:", error);
					return {configured: false};
				}) : Promise.resolve<SpeechmaticsSetupStatus | null>(null), isTauriRuntime() ? invoke<SystemSpeechSetupStatus>("get_system_speech_setup_status").catch((error) => {
					console.warn("Failed to read system speech setup status:", error);
					return {
						available: false, reason: "Local speech availability could not be determined in this app runtime.",
					};
				}) : Promise.resolve<SystemSpeechSetupStatus | null>(null),]);

				if (cancelled) {
					return;
				}

				setLanguageState(loadedLanguage);
				setConfidenceHighlightState(loadedConfidenceHighlight);
				setProfiles(loadedProfiles);
				setThemeState(loadedTheme);
				setActiveProvider(loadedProvider);
				setPreferredMicrophoneDeviceId(loadedPreferredMicrophoneDeviceId);
				setHotkeyState(loadedHotkey);
				setWriteModeHotkeyState(loadedWriteModeHotkey);
				setPauseResumeHotkeyState(loadedPauseResumeHotkey);
				setHotkeyModeState(loadedHotkeyMode);
				setReplacementRules(loadedReplacementRules);
				setReplacementRulesEnabledState(loadedReplacementRulesEnabled);
				setSilenceActionState(loadedSilenceAction);
				setSilenceSensitivityState(loadedSilenceSensitivity);
				setSilenceSecondsState(loadedSilenceSeconds);
				setPrivateModeState(loadedPrivateMode);
				setSystemFallbackEnabledState(loadedSystemFallbackEnabled);
				setHistoryEnabledState(loadedHistoryEnabled);
				setClearHistoryOnExitState(loadedClearHistoryOnExit);
				setShowOnboarding(!onboardingCompleted);
				setScreenshotState(loadedScreenshotState);
				setSpeechmaticsSetupStatus(loadedSpeechmaticsSetupStatus);
				setSystemSpeechSetupStatus(loadedSystemSpeechSetupStatus);

				try {
					const savedZoom = Number(window.localStorage.getItem(ZOOM_STORAGE_KEY));
					if (ZOOM_LEVELS.includes(savedZoom as (typeof ZOOM_LEVELS)[number])) {
						setZoomState(savedZoom);
					}
				}
				catch {
					// localStorage might be unavailable.
				}

				void refreshHistory();
				void refreshHistorySettings();
				void refreshAudioDevicesState(setDevices, setDeviceInitError, {
					preferredDeviceId: loadedPreferredMicrophoneDeviceId,
					setErrorOnFailure: true,
				});
			}
			finally {
				if (!cancelled) {
					setIsInitializing(false);
				}
			}
		};

		void initialize();

		return () => {
			cancelled = true;
		};
	}, [refreshHistory, refreshHistorySettings]);

	useEffect(() => {
		if (!screenshotState) {
			return;
		}

		if (screenshotState.transcript) {
			transcription.applySnapshot(screenshotState.transcript);
		}

		if (typeof screenshotState.writeMode === "boolean") {
			transcription.setInkMode(screenshotState.writeMode);
		}
	}, [screenshotState, transcription.applySnapshot, transcription.setInkMode]);

	useEffect(() => {
		return () => {
			for (const timeoutId of notificationTimeoutsRef.current.values()) {
				window.clearTimeout(timeoutId);
			}
			notificationTimeoutsRef.current.clear();
		};
	}, []);

	useEffect(() => {
		document.documentElement.classList.toggle("dark", theme === "dark");
		document.documentElement.dataset.theme = theme;
		document.documentElement.style.colorScheme = theme;
	}, [theme]);

	useEffect(() => {
		document.documentElement.style.zoom = `${zoom}%`;
	}, [zoom]);

	useEffect(() => {
		if (!isTauriRuntime()) {
			return;
		}

		const applyWindowSettings = async () => {
			const win = getCurrentWindow();
			if (viewMode === "compact") {
				await win.setAlwaysOnTop(true);
				await win.setMinSize(getCompactWindowMinSize());
				await win.setSize(getCompactWindowSize());
			}
			else {
				await win.setAlwaysOnTop(false);
				const {minSize, size} = await getNormalWindowSizing();
				await win.setMinSize(minSize);
				await win.setSize(size);
			}

			await win.center();
		};

			void applyWindowSettings().catch((error) => {
				console.warn("Failed to apply window settings:", error);
			});
		}, [viewMode]);

	useEffect(() => {
		const providerForPersistence = sessionProviderOverride ? activeProvider : effectiveProvider;
		if (isLanguageSupported(providerForPersistence, language)) {
			return;
		}

		const nextLanguage = getValidProfileLanguage(providerForPersistence, language);
		setLanguageState(nextLanguage);
		saveLanguage(nextLanguage);
	}, [activeProvider, effectiveProvider, language, sessionProviderOverride]);

	useEffect(() => {
		const currentState = transcription.connectionState;
		const previousState = previousConnectionStateRef.current;

		if (privateMode) {
			previousConnectionStateRef.current = currentState;
			return;
		}

		if (systemFallbackEnabled && effectiveProvider !== "system" && currentState === "error" && previousState !== "error") {
			setSessionProviderOverride("system");
		}

		previousConnectionStateRef.current = currentState;
	}, [effectiveProvider, privateMode, systemFallbackEnabled, transcription.connectionState, transcription.lastError]);

	const selectedMicrophone = devices.selectedDevice?.label || "Default Microphone";
	const languageOptions = useMemo(() => getProviderLanguages(effectiveProvider).map((code) => getLanguageOption(code)), [effectiveProvider],);
	const languageLabel = getLanguageLabel(language);
	const providerLabel = getProviderLabel(effectiveProvider);
	const targetApp = transcription.inkMode ? (activeApp?.process_name || "active app") : null;
	const currentTranscript = useMemo(() => buildTranscriptText(transcription.currentText, transcription.previewText), [transcription.currentText, transcription.previewText]);

	const systemSpeechRuntimeAvailable = isSystemSpeechRecognitionAvailable();
	const systemSpeechAvailable = isTauriRuntime()
		? (systemSpeechSetupStatus?.available ?? false) && systemSpeechRuntimeAvailable
		: systemSpeechRuntimeAvailable;
	const systemSpeechUnavailableMessage = isTauriRuntime()
		? (!(systemSpeechSetupStatus?.available ?? false)
			? (systemSpeechSetupStatus?.reason || "Local speech is unavailable in this app runtime.")
			: (systemSpeechRuntimeAvailable ? null : getSystemSpeechUnavailableMessage()))
		: (systemSpeechAvailable ? null : getSystemSpeechUnavailableMessage());
	const speechmaticsConfigured = speechmaticsSetupStatus?.configured ?? false;
	const speechmaticsUnavailableMessage = useMemo(() => {
		if (!isTauriRuntime()) {
			return `${getProviderDisplayName("speechmatics")} is only available in the Tauri desktop app.`;
		}

		if (speechmaticsConfigured) {
			return null;
		}

		if (systemSpeechAvailable) {
			return "Cloud is not configured. Add your self-hosted SPEECHMATICS_BROKER_URL and SPEECHDESK_APP_SECRET to a local .env file, or switch to Local.";
		}

		return "Cloud is not configured. Add your self-hosted SPEECHMATICS_BROKER_URL and SPEECHDESK_APP_SECRET to a local .env file, or run the bundled macOS app for local speech.";
	}, [speechmaticsConfigured, systemSpeechAvailable]);
	const canFallbackToSystem = !privateMode && systemFallbackEnabled && systemSpeechAvailable;
	const setupErrorMessage = useMemo(() => {
		if (effectiveProvider === "speechmatics") {
			if (!isTauriRuntime()) {
				return speechmaticsUnavailableMessage;
			}

			if (!speechmaticsConfigured && !canFallbackToSystem) {
				return speechmaticsUnavailableMessage;
			}

			return null;
		}

		if (!systemSpeechAvailable) {
			return systemSpeechUnavailableMessage;
		}

		return null;
	}, [canFallbackToSystem, effectiveProvider, speechmaticsConfigured, speechmaticsUnavailableMessage, systemSpeechAvailable, systemSpeechUnavailableMessage]);
	const isReady = !setupErrorMessage;

	useEffect(() => {
		setCloudDiagnosticCheck({
			status: "idle", message: null,
		});
	}, [speechmaticsConfigured]);

	useEffect(() => {
		setMicrophoneDiagnosticCheck({
			status: "idle", message: null,
		});
	}, [devices.selectedDevice?.deviceId]);

	const errorMessage = useMemo(() => {
		const deviceError = effectiveProvider === "system" ? null : (!isSessionRecording ? deviceInitError : null);
		return manualError || transcription.lastError || setupErrorMessage || deviceError;
	}, [deviceInitError, effectiveProvider, isSessionRecording, manualError, setupErrorMessage, transcription.lastError]);

	const recordingState = useMemo<RecordingState>(() => {
		if (isPaused) {
			return "paused";
		}

		if (transcription.connectionState === "connecting") {
			return "connecting";
		}

		if (transcription.connectionState === "reconnecting") {
			return "reconnecting";
		}

		if (transcription.connectionState === "error" || errorMessage) {
			return "error";
		}

		if (transcription.connectionState === "open" && isSessionRecording) {
			return "recording";
		}

		return "idle";
	}, [errorMessage, isPaused, isSessionRecording, transcription.connectionState]);

	useEffect(() => {
		if (startInFlightRef.current || recordingState === "recording" || recordingState === "connecting" || recordingState === "reconnecting") {
			return;
		}

		endUsageSession();
	}, [endUsageSession, recordingState]);

	const applyProviderSelection = useCallback((provider: SttProviderId) => {
		pendingManualProviderRef.current = null;
		if (privateMode && provider !== "system") {
			setPrivateModeState(false);
			savePrivateMode(false);
		}
		setActiveProvider(provider);
		setSessionProviderOverride(null);
		saveProvider(provider);
		setManualError(null);
	}, [privateMode]);

	useEffect(() => {
		const pendingProvider = pendingManualProviderRef.current;
		if (!pendingProvider || startInFlightRef.current || isPaused || isSessionRecording || transcription.connectionState === "connecting" || transcription.connectionState === "reconnecting") {
			return;
		}

		applyProviderSelection(pendingProvider);
	}, [applyProviderSelection, isPaused, isSessionRecording, transcription.connectionState]);

	useEffect(() => {
		const pendingProfile = pendingProfileRef.current;
		if (!pendingProfile || pendingManualProviderRef.current || startInFlightRef.current || isPaused || isSessionRecording || transcription.connectionState === "connecting" || transcription.connectionState === "reconnecting") {
			return;
		}

		pendingProfileRef.current = null;
		applyDeferredProfileSettings(pendingProfile);
	}, [applyDeferredProfileSettings, isPaused, isSessionRecording, transcription.connectionState]);

	useEffect(() => {
		if (!sessionProviderOverride || recordingState !== "idle" || pendingStartProviderRef.current) {
			return;
		}

		setSessionProviderOverride(null);
	}, [recordingState, sessionProviderOverride]);

	const statusLabel = useMemo(() => {
		switch (recordingState) {
			case "recording":
				return transcription.inkMode ? `Writing to ${targetApp || "active app"}` : "Recording";
			case "connecting":
				return "Connecting...";
			case "reconnecting":
				return "Reconnecting...";
			case "paused":
				return "Paused";
			case "error":
				return errorMessage || "Error";
			default:
				return "Ready";
		}
	}, [errorMessage, recordingState, targetApp, transcription.inkMode]);

	const fallbackReasonText = sessionProviderOverride === "system" && activeProvider !== "system"
		? `Using ${getProviderDisplayName("system")} for this session because the cloud provider is unavailable or not configured.`
		: null;

	const setupDiagnostics = useMemo<SetupDiagnostics>(() => {
		const cloud = (() => {
			if (cloudDiagnosticCheck.status === "checking") {
				return {
					status: "checking", summary: `Checking ${getProviderDisplayName("speechmatics")} broker access...`,
				} satisfies SetupDiagnosticItem;
			}

			if (!isTauriRuntime()) {
				return {
					status: "error", summary: speechmaticsUnavailableMessage || `${getProviderDisplayName("speechmatics")} is unavailable in this runtime.`,
				} satisfies SetupDiagnosticItem;
			}

			if (!speechmaticsConfigured) {
				return {
					status: "error", summary: speechmaticsUnavailableMessage || `${getProviderDisplayName("speechmatics")} is not configured.`,
				} satisfies SetupDiagnosticItem;
			}

			if (cloudDiagnosticCheck.status === "error") {
				return {
					status: "error", summary: cloudDiagnosticCheck.message || `${getProviderDisplayName("speechmatics")} broker check failed.`,
				} satisfies SetupDiagnosticItem;
			}

			if (cloudDiagnosticCheck.status === "ready") {
				return {
					status: "ready", summary: `${getProviderDisplayName("speechmatics")} broker responded and returned a realtime token.`,
				} satisfies SetupDiagnosticItem;
			}

			return {
				status: "warning", summary: `${getProviderDisplayName("speechmatics")} is configured. Run checks to verify broker connectivity.`,
			} satisfies SetupDiagnosticItem;
		})();

		const local = systemSpeechAvailable ? {
			status: "ready", summary: `${getProviderDisplayName("system")} is available in this runtime.`,
		} satisfies SetupDiagnosticItem : {
			status: "error", summary: systemSpeechUnavailableMessage || `${getProviderDisplayName("system")} is unavailable in this runtime.`,
		} satisfies SetupDiagnosticItem;

		const microphone = (() => {
			if (microphoneDiagnosticCheck.status === "checking") {
				return {
					status: "checking", summary: "Checking microphone access and selected input...",
				} satisfies SetupDiagnosticItem;
			}

			if (microphoneDiagnosticCheck.status === "error") {
				return {
					status: "error", summary: microphoneDiagnosticCheck.message || deviceInitError || "Microphone access check failed.",
				} satisfies SetupDiagnosticItem;
			}

			if (microphoneDiagnosticCheck.status === "ready") {
				return {
					status: "ready", summary: `SpeechDesk can access ${selectedMicrophone}.`,
				} satisfies SetupDiagnosticItem;
			}

			if (devices.devices.length === 0) {
				return {
					status: "error", summary: deviceInitError || NO_AUDIO_INPUT_DEVICE_MESSAGE,
				} satisfies SetupDiagnosticItem;
			}

			return {
				status: "warning", summary: `Run checks to verify access to ${selectedMicrophone}.`,
			} satisfies SetupDiagnosticItem;
		})();

		return {
			checkedAt: setupDiagnosticsCheckedAt, isRunning: isRunningSetupDiagnostics, cloud, local, microphone,
		};
	}, [cloudDiagnosticCheck.message, cloudDiagnosticCheck.status, deviceInitError, devices.devices.length, isRunningSetupDiagnostics, selectedMicrophone, setupDiagnosticsCheckedAt, speechmaticsConfigured, speechmaticsUnavailableMessage, systemSpeechAvailable, systemSpeechUnavailableMessage, microphoneDiagnosticCheck.message, microphoneDiagnosticCheck.status]);

	const selectDevice = useCallback((deviceId: string) => {
		const selected = devices.devices.find((device) => device.deviceId === deviceId) || null;
		setDevices((previous) => ({...previous, selectedDevice: selected}));
		setPreferredMicrophoneDeviceId(selected ? deviceId : null);
		saveMicrophoneDeviceId(selected ? deviceId : null);
		setManualError(null);
	}, [devices.devices]);

	const changeLanguage = useCallback((nextLanguage: string) => {
		setLanguageState(nextLanguage);
		saveLanguage(nextLanguage);
	}, []);

	const changeProvider = useCallback((provider: SttProviderId) => {
		pendingProfileRef.current = null;

		const needsUnlock = privateMode && provider !== "system";
		if (provider === activeProvider && !sessionProviderOverride && !needsUnlock) {
			return;
		}

		if (startInFlightRef.current || isPaused || isSessionRecording || transcription.connectionState === "connecting" || transcription.connectionState === "reconnecting") {
			pendingManualProviderRef.current = provider;
			void transcription.stopTranscription().catch(() => {
				// noop
			});
			setSystemRecordingActive(false);
			stopAudioRecording();
			setIsPaused(false);
			return;
		}

		applyProviderSelection(provider);
	}, [activeProvider, applyProviderSelection, isPaused, isSessionRecording, privateMode, sessionProviderOverride, stopAudioRecording, transcription]);

	const changeConfidenceHighlight = useCallback((enabled: boolean) => {
		setConfidenceHighlightState(enabled);
		saveConfidenceHighlight(enabled);
	}, []);

	const changeTheme = useCallback((nextTheme: "light" | "dark") => {
		suppressThemeTransitions();
		setThemeState(nextTheme);
		saveTheme(nextTheme);
	}, []);

	const toggleTheme = useCallback(() => {
		const nextTheme = theme === "light" ? "dark" : "light";
		changeTheme(nextTheme);
	}, [changeTheme, theme]);

	const setZoom = useCallback((value: number) => {
		if (!ZOOM_LEVELS.includes(value as (typeof ZOOM_LEVELS)[number])) {
			return;
		}

		setZoomState(value);
		try {
			window.localStorage.setItem(ZOOM_STORAGE_KEY, String(value));
		}
		catch {
			// localStorage may be unavailable.
		}
	}, []);

	const setHotkey = useCallback((nextHotkey: string) => {
		setHotkeyState(nextHotkey);
		saveHotkey(nextHotkey);
	}, []);

	const setWriteModeHotkey = useCallback((nextHotkey: string) => {
		setWriteModeHotkeyState(nextHotkey);
		saveWriteModeHotkey(nextHotkey);
	}, []);

	const setPauseResumeHotkey = useCallback((nextHotkey: string) => {
		setPauseResumeHotkeyState(nextHotkey);
		savePauseResumeHotkey(nextHotkey);
	}, []);

	const setHotkeyMode = useCallback((nextMode: HotkeyMode) => {
		setHotkeyModeState(nextMode);
		saveHotkeyMode(nextMode);
	}, []);

	const setSilenceAction = useCallback((nextAction: SilenceAction) => {
		setSilenceActionState(nextAction);
		saveSilenceAction(nextAction);
	}, []);

	const setSilenceSeconds = useCallback((value: number) => {
		const nextValue = Math.max(5, Math.min(600, Math.round(value / 5) * 5));
		setSilenceSecondsState(nextValue);
		saveSilenceSeconds(nextValue);
	}, []);

	const setSilenceSensitivity = useCallback((value: SilenceSensitivity) => {
		setSilenceSensitivityState(value);
		saveSilenceSensitivity(value);
	}, []);

	const setPrivateMode = useCallback((enabled: boolean) => {
		setPrivateModeState(enabled);
		savePrivateMode(enabled);
		if (enabled) {
			setSessionProviderOverride(null);
		}
	}, []);

	const setSystemFallbackEnabled = useCallback((enabled: boolean) => {
		setSystemFallbackEnabledState(enabled);
		saveSystemFallbackEnabled(enabled);
	}, []);

	const setReplacementRulesEnabled = useCallback((enabled: boolean) => {
		setReplacementRulesEnabledState(enabled);
		saveReplacementRulesEnabled(enabled);
	}, []);

	const setHistoryEnabled = useCallback((enabled: boolean) => {
		setHistoryEnabledState(enabled);
		saveHistoryEnabled(enabled);
	}, []);

	const setClearHistoryOnExit = useCallback((enabled: boolean) => {
		setClearHistoryOnExitState(enabled);
		saveClearHistoryOnExit(enabled);
	}, []);

	const setViewMode = useCallback((mode: ViewMode) => {
		setViewModeState(mode);
		try {
			window.localStorage.setItem("speechdesk.compactMode", String(mode === "compact"));
		}
		catch {
			// localStorage may be unavailable.
		}
	}, []);

	const runSetupDiagnostics = useCallback(async () => {
		if (isRunningSetupDiagnostics) {
			return;
		}

		setIsRunningSetupDiagnostics(true);
		const preferredDeviceId = devices.selectedDevice?.deviceId || preferredMicrophoneDeviceId || null;

		const checks = [async () => {
			if (!isTauriRuntime() || !speechmaticsConfigured) {
				return;
			}

			setCloudDiagnosticCheck({
				status: "checking", message: null,
			});

			try {
				await getSpeechmaticsAuth();
				setCloudDiagnosticCheck({
					status: "ready", message: null,
				});
			}
			catch (error) {
				setCloudDiagnosticCheck({
					status: "error",
					message: error instanceof Error ? error.message : `${getProviderDisplayName("speechmatics")} broker check failed.`,
				});
			}
		}, async () => {
			setMicrophoneDiagnosticCheck({
				status: "checking", message: null,
			});

			try {
				const stream = await requestRecordingMicrophoneAccess(preferredDeviceId);
				stopMediaStream(stream);
				setDeviceInitError(null);
				await refreshAudioDevicesState(setDevices, setDeviceInitError, {
					preferredDeviceId,
					clearErrorOnSuccess: true,
				});
				setMicrophoneDiagnosticCheck({
					status: "ready", message: null,
				});
			}
			catch (error) {
				const message = getMicrophoneInitErrorMessage(error);
				setDeviceInitError(message);
				setMicrophoneDiagnosticCheck({
					status: "error", message,
				});
			}
		}];

		try {
			await Promise.all(checks.map((check) => check()));
			setSetupDiagnosticsCheckedAt(Date.now());
		}
		finally {
			setIsRunningSetupDiagnostics(false);
		}
	}, [devices.selectedDevice?.deviceId, getSpeechmaticsAuth, isRunningSetupDiagnostics, preferredMicrophoneDeviceId, speechmaticsConfigured]);

	const persistHistoryLocally = useCallback((nextHistory: HistoryItem[]) => {
		const sortedHistory = sortHistoryItems(nextHistory);
		historyRef.current = sortedHistory;
		setHistory(sortedHistory);
		saveHistory(sortedHistory);
	}, []);

	const clearStoredHistory = useCallback(async () => {
		persistHistoryLocally([]);
		try {
			await historyRepository.clear();
		}
		catch (error) {
			console.error("Failed to clear history:", error);
		}
	}, [persistHistoryLocally]);

	useEffect(() => {
		if (!clearHistoryOnExit) {
			return;
		}

		let closing = false;
		const handleBeforeUnload = () => {
			if (closing) {
				return;
			}

			closing = true;
			void clearStoredHistory();
		};

		window.addEventListener("beforeunload", handleBeforeUnload);

		let unlisten: (() => void) | undefined;
		if (isTauriRuntime()) {
			const win = getCurrentWindow();
			void win.onCloseRequested(async (event) => {
				if (closing) {
					return;
				}

				closing = true;
				event.preventDefault();
				await clearStoredHistory();
				await win.destroy();
			}).then((callback) => {
				unlisten = callback;
			}).catch((error) => {
				console.error("Failed to register history cleanup on exit:", error);
			});
		}

		return () => {
			window.removeEventListener("beforeunload", handleBeforeUnload);
			unlisten?.();
		};
	}, [clearHistoryOnExit, clearStoredHistory]);

	const addToHistory = useCallback((text: string, appName?: string) => {
		if (!historyEnabled) {
			return;
		}

		const trimmed = text.trim();
		if (!trimmed) {
			return;
		}

		const newItem: HistoryItem = {
			id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, text: trimmed, timestamp: Date.now(), appName, pinned: false, tags: [],
		};

		const nextHistory = [newItem, ...historyRef.current];
		persistHistoryLocally(nextHistory);

		void historyRepository.add(newItem)
			.then(() => refreshHistory())
			.catch((error) => {
				console.error("Failed to add history item:", error);
				persistHistoryLocally(historyRef.current.filter((item) => item.id !== newItem.id));
				notify({
					message: "Transcript history could not be saved.",
					tone: "error",
					title: "History save failed",
				});
			});
	}, [historyEnabled, notify, persistHistoryLocally, refreshHistory]);

	const stopSession = useCallback(async () => {
		if (stopInFlightRef.current) {
			return;
		}

		stopInFlightRef.current = true;
		const fallbackText = buildExportText().trim();

		try {
			const stopTranscriptionPromise = transcription.stopTranscription().catch(() => {
				// noop
			});

			stopAudioRecording();
			setSystemRecordingActive(false);
			setIsPaused(false);
			setManualError(null);

			await stopTranscriptionPromise;
			const finalizedText = buildExportText().trim() || fallbackText;
			addToHistory(finalizedText, activeApp?.process_name);
		}
		finally {
			stopInFlightRef.current = false;
		}
	}, [activeApp?.process_name, addToHistory, buildExportText, stopAudioRecording, transcription]);

	const pauseSession = useCallback(async () => {
		if (!isSessionRecording) {
			return;
		}

		try {
			await transcription.stopTranscription();
			stopAudioRecording();
			setSystemRecordingActive(false);
			setIsPaused(true);
			setManualError(null);
		}
		catch (error) {
			const message = error instanceof Error ? error.message : "Failed to pause recording";
			setManualError(message);
		}
	}, [isSessionRecording, stopAudioRecording, transcription]);


	const {processChunk, reset: resetSilenceDetector} = useSilenceDetector({
		enabled: isRecording || systemRecordingActive, thresholdSeconds: silenceSeconds, sensitivity: silenceSensitivity, onSilence: () => {
			if (!isSessionRecording) {
				return;
			}

			if (silenceAction === "pause") {
				void pauseSession();
				return;
			}

			if (silenceAction === "stop") {
				void stopSession();
			}
		},
	});

	const startSession = useCallback(async () => {
		if (isSessionRecording || startInFlightRef.current) {
			return;
		}

		startInFlightRef.current = true;
		setManualError(null);
		setIsPaused(false);
		const sessionLanguage = sessionProviderOverride && !isLanguageSupported(effectiveProvider, language)
			? getValidProfileLanguage(effectiveProvider, language)
			: language;
		let microphoneStream: MediaStream | null = null;

		try {
			if (effectiveProvider === "system" && !systemSpeechAvailable) {
				throw new Error(systemSpeechUnavailableMessage || "Local speech is unavailable in this app runtime.");
			}

			if (effectiveProvider === "speechmatics" && !speechmaticsConfigured) {
				if (canFallbackToSystem) {
					pendingStartProviderRef.current = "system";
					setSessionProviderOverride("system");
					return;
				}

					throw new Error(speechmaticsUnavailableMessage || "Cloud is not configured.");
				}

			let authorizedDevices: Devices | null = null;
			const readyDevices = await refreshAudioDevicesState(setDevices, setDeviceInitError, {
				preferredDeviceId: preferredMicrophoneDeviceId || devices.selectedDevice?.deviceId || null,
			});
			const preferredDeviceId = readyDevices.selectedDevice?.deviceId || preferredMicrophoneDeviceId || devices.selectedDevice?.deviceId || null;

			try {
				microphoneStream = await requestRecordingMicrophoneAccess(preferredDeviceId);
			}
			catch (error) {
				const message = getMicrophoneInitErrorMessage(error);
				setDeviceInitError(message);
				throw new Error(message);
			}

			authorizedDevices = await refreshAudioDevicesState(setDevices, setDeviceInitError, {
				preferredDeviceId,
				clearErrorOnSuccess: true,
				setErrorOnFailure: true,
				throwOnError: true,
				throwOnMissingDevice: true,
				setMissingDeviceError: true,
			}).catch((error) => {
				stopMediaStream(microphoneStream);
				throw error;
			});

			resetSilenceDetector();
			const sessionInfo = await transcription.startTranscription(sessionLanguage);
			if (effectiveProvider === "system") {
				const deviceId = authorizedDevices?.selectedDevice?.deviceId || preferredMicrophoneDeviceId || devices.selectedDevice?.deviceId || null;
				if (!deviceId) {
					stopMediaStream(microphoneStream);
					throw new Error(NO_AUDIO_INPUT_DEVICE_MESSAGE);
				}

				await startAudioRecording({
					deviceId,
					sampleRate: 16000,
					stream: microphoneStream,
					onAudioChunk: (chunk) => {
						processChunk(chunk);
					},
				});
				microphoneStream = null;

				setSystemRecordingActive(true);
				startUsageSession(effectiveProvider, sessionInfo.apiName);
			}
			else {
				const deviceId = authorizedDevices?.selectedDevice?.deviceId || devices.selectedDevice?.deviceId || null;
				if (!deviceId) {
					stopMediaStream(microphoneStream);
					throw new Error(NO_AUDIO_INPUT_DEVICE_MESSAGE);
				}

				await startAudioRecording({
					deviceId,
					sampleRate: 16000,
					stream: microphoneStream,
					onAudioChunk: (chunk) => {
						transcription.sendAudio(chunk);
						processChunk(chunk);
					},
				});
				microphoneStream = null;
				startUsageSession(effectiveProvider, sessionInfo.apiName);
			}
		}
		catch (error) {
			try {
				await transcription.stopTranscription();
			}
			catch {
				// noop
			}

			const message = error instanceof Error ? error.message : getMicrophoneInitErrorMessage(error);
			setManualError(message);
			stopMediaStream(microphoneStream);
			stopAudioRecording();
			setSystemRecordingActive(false);
		}
		finally {
			startInFlightRef.current = false;
		}
	}, [canFallbackToSystem, devices.selectedDevice?.deviceId, effectiveProvider, isSessionRecording, language, preferredMicrophoneDeviceId, processChunk, resetSilenceDetector, sessionProviderOverride, speechmaticsConfigured, speechmaticsUnavailableMessage, startAudioRecording, startUsageSession, stopAudioRecording, systemSpeechAvailable, systemSpeechUnavailableMessage, transcription]);

	const resumeSession = useCallback(async () => {
		if (!isPaused) {
			return;
		}

		await startSession();
	}, [isPaused, startSession]);

	useEffect(() => {
		const pendingProvider = pendingStartProviderRef.current;
		if (!pendingProvider || pendingProvider !== effectiveProvider || startInFlightRef.current || isSessionRecording) {
			return;
		}

		pendingStartProviderRef.current = null;
		void startSession();
	}, [effectiveProvider, isSessionRecording, startSession]);

	useEffect(() => {
		if (!isSessionRecording) {
			resetSilenceDetector();
		}
	}, [isSessionRecording, resetSilenceDetector]);

	useEffect(() => {
		if (recordingState === "recording" || recordingState === "idle") {
			setManualError(null);
		}
	}, [recordingState]);

	useEffect(() => {
		if (effectiveProvider !== "system") {
			return;
		}

		if (transcription.connectionState === "closed" || transcription.connectionState === "error") {
			setSystemRecordingActive(false);
			stopAudioRecording();
		}
	}, [effectiveProvider, stopAudioRecording, transcription.connectionState]);

	const onHotkeyPressed = useCallback(() => {
		if (hotkeyMode === "hold") {
			void startSession();
			return;
		}

		if (recordingState === "recording") {
			void stopSession();
			return;
		}

		if (recordingState === "paused") {
			void resumeSession();
			return;
		}

		void startSession();
	}, [hotkeyMode, recordingState, resumeSession, startSession, stopSession]);

		const onHotkeyReleased = useCallback(() => {
			if (hotkeyMode === "hold") {
				void stopSession();
			}
		}, [hotkeyMode, stopSession]);

		const onWriteModeHotkeyPressed = useCallback(() => {
			transcription.setInkMode(!transcription.inkMode);
		}, [transcription]);

		const onPauseResumeHotkeyPressed = useCallback(() => {
			if (recordingState === "recording") {
				void pauseSession();
				return;
			}

			if (recordingState === "paused") {
				void resumeSession();
			}
		}, [pauseSession, recordingState, resumeSession]);

	const recordHotkeyRegistration = useGlobalShortcut({onPressed: onHotkeyPressed, onReleased: onHotkeyReleased, hotkey});
	const writeModeHotkeyRegistration = useGlobalShortcut({onPressed: onWriteModeHotkeyPressed, hotkey: writeModeHotkey});
	const pauseResumeHotkeyRegistration = useGlobalShortcut({onPressed: onPauseResumeHotkeyPressed, hotkey: pauseResumeHotkey});
	const hotkeyRegistrationErrors = useMemo(() => ({
		record: recordHotkeyRegistration.registrationError,
		writeMode: writeModeHotkeyRegistration.registrationError,
		pauseResume: pauseResumeHotkeyRegistration.registrationError,
	}), [pauseResumeHotkeyRegistration.registrationError, recordHotkeyRegistration.registrationError, writeModeHotkeyRegistration.registrationError]);

		const clearTranscript = useCallback(() => {
			transcription.clearText();
		}, [transcription]);

	const copyTranscript = useCallback(async () => {
		const text = buildExportText();
		await copyText(text, "Transcript copied to clipboard.");
	}, [buildExportText, copyText]);

	const exportText = useCallback(async (format: ExportFormat, text?: string) => {
		const content = (text || buildExportText()).trim();
		if (!content) {
			notify({
				message: "Nothing to export yet.",
				tone: "info",
			});
			return;
		}

		try {
			const didExport = await exportTranscript({
				text: content, provider: effectiveProvider, language, format,
			});
			if (didExport) {
				notify({
					message: `Exported ${format.toUpperCase()} transcript.`,
					tone: "success",
				});
			}
		}
		catch (error) {
			const message = error instanceof Error ? error.message : "Failed to export transcript";
			console.error("Export failed:", error);
			notify({
				message,
				tone: "error",
				title: "Export failed",
			});
		}
	}, [buildExportText, effectiveProvider, language, notify]);

	const deleteHistoryItem = useCallback((id: string) => {
		const previousHistory = historyRef.current;
		const nextHistory = previousHistory.filter((item) => item.id !== id);
		persistHistoryLocally(nextHistory);
		void historyRepository.delete(id).catch((error) => {
			console.error("Failed to delete history item:", error);
			persistHistoryLocally(previousHistory);
			notify({
				message: "The transcript could not be deleted. Your history was restored.",
				tone: "error",
				title: "Delete failed",
			});
		});
	}, [notify, persistHistoryLocally]);

	const clearHistory = useCallback(() => {
		const previousHistory = historyRef.current;
		persistHistoryLocally([]);
		void historyRepository.clear().catch((error) => {
			console.error("Failed to clear history:", error);
			persistHistoryLocally(previousHistory);
			notify({
				message: "History could not be cleared. Previous entries were restored.",
				tone: "error",
				title: "Clear failed",
			});
		});
	}, [notify, persistHistoryLocally]);

	const setHistoryItemPinned = useCallback((id: string, pinned: boolean) => {
		const previousHistory = historyRef.current;
		const nextHistory = previousHistory.map((item) => item.id === id ? {...item, pinned} : item);
		persistHistoryLocally(nextHistory);
		void historyRepository.setPinned(id, pinned).catch((error) => {
			console.error("Failed to update pin state:", error);
			persistHistoryLocally(previousHistory);
			notify({
				message: "The pin change did not save. Your history was restored.",
				tone: "error",
				title: "Pin update failed",
			});
		});
	}, [notify, persistHistoryLocally]);

	const setHistoryItemTags = useCallback((id: string, tags: string[]) => {
		const nextTags = tags.map((tag) => tag.trim()).filter(Boolean);
		const previousHistory = historyRef.current;
		const nextHistory = previousHistory.map((item) => item.id === id ? {...item, tags: nextTags} : item);
		persistHistoryLocally(nextHistory);
		void historyRepository.setTags(id, nextTags).catch((error) => {
			console.error("Failed to update tags:", error);
			persistHistoryLocally(previousHistory);
			notify({
				message: "The tag change did not save. Your history was restored.",
				tone: "error",
				title: "Tag update failed",
			});
		});
	}, [notify, persistHistoryLocally]);

	const setHistorySettings = useCallback((nextSettings: HistorySettings) => {
		const normalized: HistorySettings = {
			retentionDays: Math.max(0, Math.round(nextSettings.retentionDays)), maxItems: Math.max(0, Math.round(nextSettings.maxItems)),
		};

		const previousSettings = historySettingsRef.current;
		historySettingsRef.current = normalized;
		setHistorySettingsState(normalized);
		void historyRepository.setSettings(normalized)
			.then(() => refreshHistory())
			.catch((error) => {
				console.error("Failed to update history settings:", error);
				historySettingsRef.current = previousSettings;
				setHistorySettingsState(previousSettings);
				notify({
					message: "History settings could not be saved.",
					tone: "error",
					title: "Settings update failed",
				});
			});
	}, [notify, refreshHistory]);

	const addReplacementRule = useCallback((source: string, target: string, matchCase: boolean): string | null => {
		if (replacementRules.length >= MAX_REPLACEMENT_RULES) {
			return `You can only add up to ${MAX_REPLACEMENT_RULES} replacement rules.`;
		}

		const parsed = parseRule({
			id: `rr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, source, target, matchCase,
		});
		if (!parsed) {
			return "Please provide valid source and target values.";
		}

		const duplicate = replacementRules.some((rule) => rule.source.toLocaleLowerCase() === parsed.source.toLocaleLowerCase() && rule.matchCase === parsed.matchCase,);
		if (duplicate) {
			return "A rule for this source already exists.";
		}

		const nextRules = [...replacementRules, parsed];
		setReplacementRules(nextRules);
		saveReplacementRules(nextRules);
		return null;
	}, [replacementRules]);

	const updateReplacementRule = useCallback((nextRule: ReplacementRule): string | null => {
		const parsed = parseRule(nextRule);
		if (!parsed) {
			return "Please provide valid source and target values.";
		}

		const conflict = replacementRules.some((rule) => rule.id !== parsed.id && rule.source.toLocaleLowerCase() === parsed.source.toLocaleLowerCase() && rule.matchCase === parsed.matchCase,);
		if (conflict) {
			return "A rule for this source already exists.";
		}

		const nextRules = replacementRules.map((rule) => rule.id === parsed.id ? parsed : rule);
		setReplacementRules(nextRules);
		saveReplacementRules(nextRules);
		return null;
	}, [replacementRules]);

	const deleteReplacementRule = useCallback((id: string) => {
		const nextRules = replacementRules.filter((rule) => rule.id !== id);
		setReplacementRules(nextRules);
		saveReplacementRules(nextRules);
	}, [replacementRules]);

	const saveProfileForActiveApp = useCallback((titleContainsRaw?: string): string | null => {
		if (!activeAppKey) {
			return "Focus another app first so SpeechDesk can detect it.";
		}

		const titleContains = titleContainsRaw?.trim() || undefined;
		const normalizedTitleContains = titleContains?.toLowerCase() || "";
		const existing = profiles.find((profile) => {
			if (profile.matcher.appKey !== activeAppKey) {
				return false;
			}

			return (profile.matcher.titleContains || "").trim().toLowerCase() === normalizedTitleContains;
		});
		const appLabel = activeApp?.process_name || activeAppKey;
		const nextProfile: AppProfile = {
			key: existing?.key || `profile_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
			label: existing?.label || (titleContains ? `${appLabel}: ${titleContains}` : appLabel),
			matcher: {
				appKey: activeAppKey, titleContains,
			},
			provider: activeProvider,
			language: getValidProfileLanguage(activeProvider, language),
			inkMode: transcription.inkMode,
			confidenceHighlight,
			privateMode,
			systemFallbackEnabled,
		};

		const nextProfiles = existing
			? profiles.map((profile) => profile.key === existing.key ? nextProfile : profile)
			: [...profiles, nextProfile];

		setProfiles(nextProfiles);
		saveProfiles(nextProfiles);
		return null;
	}, [activeApp?.process_name, activeAppKey, activeProvider, confidenceHighlight, language, privateMode, profiles, systemFallbackEnabled, transcription.inkMode]);

	const deleteProfile = useCallback((key: string) => {
		const nextProfiles = profiles.filter((profile) => profile.key !== key);
		setProfiles(nextProfiles);
		saveProfiles(nextProfiles);
	}, [profiles]);

	const updateProfile = useCallback((key: string, updates: {
		label: string; titleContains?: string; provider: SttProviderId; language: string;
	}) => {
		const cleanLabel = updates.label.trim();
		if (!cleanLabel) {
			return;
		}

		const nextProfiles = profiles.map((profile) => {
			if (profile.key !== key) {
				return profile;
			}

			const nextProvider = updates.provider;

			return {
				...profile,
				label: cleanLabel,
				matcher: {
					appKey: profile.matcher?.appKey || profile.key, titleContains: updates.titleContains?.trim() || undefined,
				},
				provider: nextProvider,
				language: getValidProfileLanguage(nextProvider, updates.language),
			};
		});

		setProfiles(nextProfiles);
		saveProfiles(nextProfiles);
	}, [profiles]);

	const completeOnboarding = useCallback(() => {
		setShowOnboarding(false);
		saveOnboardingCompleted(true);
	}, []);

	const shellContextValue = useMemo<ShellContextType>(() => ({
		viewMode, setViewMode, showOnboarding, completeOnboarding, theme, setTheme: changeTheme, toggleTheme, zoom, zoomLevels: ZOOM_LEVELS, setZoom,
	}), [viewMode, setViewMode, showOnboarding, completeOnboarding, theme, changeTheme, toggleTheme, zoom, setZoom]);

	const usageContextValue = useMemo<UsageContextType>(() => ({
		usageSessions, usageSummary, activeUsageStartedAt, activeUsageDurationMs, clearUsageSessions,
	}), [usageSessions, usageSummary, activeUsageStartedAt, activeUsageDurationMs, clearUsageSessions]);

	const historyContextValue = useMemo<HistoryContextType>(() => ({
		history,
		exportText,
		copyText,
		deleteHistoryItem,
		setHistoryItemPinned,
		setHistoryItemTags,
		historyEnabled,
		setHistoryEnabled,
		clearHistoryOnExit,
		setClearHistoryOnExit,
		historySettings,
		setHistorySettings,
		clearHistory,
	}), [history, exportText, copyText, deleteHistoryItem, setHistoryItemPinned, setHistoryItemTags, historyEnabled, setHistoryEnabled, clearHistoryOnExit, setClearHistoryOnExit, historySettings, setHistorySettings, clearHistory]);

	const notificationsContextValue = useMemo<NotificationsContextType>(() => ({
		notifications, dismissNotification,
	}), [dismissNotification, notifications]);

	const contextValue = useMemo<TranscriptionContextType>(() => ({
		recordingState, statusLabel, isReady, errorMessage, fallbackReasonText, currentText: transcription.currentText, previewText: transcription.previewText,
		currentTranscript, language, languageLabel, languageOptions, setLanguage: changeLanguage, provider: effectiveProvider,
		preferredProvider: activeProvider, providerLabel, providerOptions: PROVIDER_OPTIONS, setProvider: changeProvider, writeMode: transcription.inkMode,
		setWriteMode: transcription.setInkMode, confidenceHighlight, setConfidenceHighlight: changeConfidenceHighlight, devices, selectedMicrophone,
		setSelectedMicrophone: selectDevice, targetApp, activeApp, viewMode, setViewMode, startRecording: startSession, stopRecording: stopSession,
		pauseRecording: pauseSession, resumeRecording: resumeSession, clearTranscript, copyTranscript, exportText, hotkey, setHotkey, writeModeHotkey, setWriteModeHotkey,
		pauseResumeHotkey, setPauseResumeHotkey, hotkeyRegistrationErrors, hotkeyMode, setHotkeyMode, silenceAction, setSilenceAction, silenceSeconds, silenceSensitivity, setSilenceSensitivity,
		setSilenceSeconds, privateMode, setPrivateMode, systemFallbackEnabled, setSystemFallbackEnabled, replacementRulesEnabled, setReplacementRulesEnabled,
		replacementRules, addReplacementRule, updateReplacementRule, deleteReplacementRule, history, historyEnabled, setHistoryEnabled, clearHistoryOnExit,
		setClearHistoryOnExit, historySettings, setHistorySettings, clearHistory, deleteHistoryItem, setHistoryItemPinned, usageSessions, usageSummary,
		clearUsageSessions, activeUsageStartedAt, activeUsageDurationMs, setHistoryItemTags, profiles, saveProfileForActiveApp, deleteProfile, updateProfile,
		activeAppKey, activeAppWindowTitle, theme, setTheme: changeTheme, toggleTheme, zoom, zoomLevels: ZOOM_LEVELS, setZoom,
		setupDiagnostics, runSetupDiagnostics, showOnboarding, completeOnboarding, getLanguageLabel, getProviderLabel,
	}), [recordingState, statusLabel, isReady, errorMessage, fallbackReasonText, transcription.currentText, transcription.previewText, currentTranscript, language, languageLabel, languageOptions, changeLanguage, effectiveProvider, activeProvider, providerLabel, changeProvider, transcription.inkMode, transcription.setInkMode, confidenceHighlight, changeConfidenceHighlight, devices, selectedMicrophone, selectDevice, targetApp, activeApp, viewMode, setViewMode, startSession, stopSession, pauseSession, resumeSession, clearTranscript, copyTranscript, exportText, hotkey, setHotkey, writeModeHotkey, setWriteModeHotkey, pauseResumeHotkey, setPauseResumeHotkey, hotkeyRegistrationErrors, hotkeyMode, setHotkeyMode, silenceAction, setSilenceAction, silenceSeconds, silenceSensitivity, setSilenceSensitivity, setSilenceSeconds, privateMode, setPrivateMode, systemFallbackEnabled, setSystemFallbackEnabled, replacementRulesEnabled, setReplacementRulesEnabled, replacementRules, addReplacementRule, updateReplacementRule, deleteReplacementRule, history, historyEnabled, setHistoryEnabled, clearHistoryOnExit, setClearHistoryOnExit, historySettings, setHistorySettings, clearHistory, deleteHistoryItem, setHistoryItemPinned, usageSessions, usageSummary, clearUsageSessions, activeUsageStartedAt, activeUsageDurationMs, setHistoryItemTags, profiles, saveProfileForActiveApp, deleteProfile, updateProfile, activeAppKey, activeAppWindowTitle, theme, changeTheme, toggleTheme, zoom, setZoom, setupDiagnostics, runSetupDiagnostics, showOnboarding, completeOnboarding,]);

	if (isInitializing) {
		return <LoadingScreen message="Loading..."/>;
	}

	return (<TranscriptionShellContext.Provider value={shellContextValue}>
      <TranscriptionUsageContext.Provider value={usageContextValue}>
        <TranscriptionHistoryContext.Provider value={historyContextValue}>
          <TranscriptionNotificationsContext.Provider value={notificationsContextValue}>
            <TranscriptionContext.Provider value={contextValue}>
              {children}
            </TranscriptionContext.Provider>
          </TranscriptionNotificationsContext.Provider>
        </TranscriptionHistoryContext.Provider>
      </TranscriptionUsageContext.Provider>
    </TranscriptionShellContext.Provider>);
}


export function useTranscription() {
	const context = useContext(TranscriptionContext);
	if (!context) {
		throw new Error("useTranscription must be used within TranscriptionProvider");
	}

	return context;
}

export function useShellState() {
	const context = useContext(TranscriptionShellContext);
	if (!context) {
		throw new Error("useShellState must be used within TranscriptionProvider");
	}

	return context;
}

export function useUsageState() {
	const context = useContext(TranscriptionUsageContext);
	if (!context) {
		throw new Error("useUsageState must be used within TranscriptionProvider");
	}

	return context;
}

export function useHistoryState() {
	const context = useContext(TranscriptionHistoryContext);
	if (!context) {
		throw new Error("useHistoryState must be used within TranscriptionProvider");
	}

	return context;
}

export function useNotificationsState() {
	const context = useContext(TranscriptionNotificationsContext);
	if (!context) {
		throw new Error("useNotificationsState must be used within TranscriptionProvider");
	}

	return context;
}


function LoadingScreen({message}: { message: string }) {
	return (<div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50 text-zinc-900">
      <img src="/icon.png" alt="SpeechDesk Logo" className="size-16 rounded-2xl"/>
      <p className="text-sm font-medium">{message}</p>
    </div>);
}

const sortHistoryItems = (items: HistoryItem[]): HistoryItem[] => {
	return [...items].sort((left, right) => {
		if (left.pinned !== right.pinned) {
			return left.pinned ? -1 : 1;
		}

		return right.timestamp - left.timestamp;
	});
};


const AUDIO_DEVICE_ENUMERATION_ERROR_MESSAGE = "Unable to list audio input devices. Please restart SpeechDesk and try again.";
const NO_AUDIO_INPUT_DEVICE_MESSAGE = "No audio input device found. Please connect a microphone.";

const refreshAudioDevicesState = async (
	setDevices: (devices: Devices) => void,
	setDeviceInitError: (value: string | null) => void,
	options: {
		preferredDeviceId?: string | null; clearErrorOnSuccess?: boolean; setErrorOnFailure?: boolean; throwOnError?: boolean;
		throwOnMissingDevice?: boolean; setMissingDeviceError?: boolean;
	} = {},
): Promise<Devices> => {
	let nextDevices: Devices;

	try {
		nextDevices = await refreshAudioDevices(options.preferredDeviceId);
	}
	catch (error) {
		setDevices({devices: [], selectedDevice: null});
		if (options.setErrorOnFailure) {
			setDeviceInitError(AUDIO_DEVICE_ENUMERATION_ERROR_MESSAGE);
		}
		console.error("Failed to enumerate audio devices:", error);
		if (options.throwOnError) {
			throw new Error(AUDIO_DEVICE_ENUMERATION_ERROR_MESSAGE);
		}
		return {devices: [], selectedDevice: null};
	}
	setDevices(nextDevices);

	if (nextDevices.devices.length === 0 && options.throwOnMissingDevice) {
		if (options.setMissingDeviceError) {
			setDeviceInitError(NO_AUDIO_INPUT_DEVICE_MESSAGE);
		}
		throw new Error(NO_AUDIO_INPUT_DEVICE_MESSAGE);
	}

	if (options.clearErrorOnSuccess) {
		setDeviceInitError(null);
	}

	return nextDevices;
};
