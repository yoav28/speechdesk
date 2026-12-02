import {invoke} from "@tauri-apps/api/core";
import {useEffect, useRef, useState} from "react";
import {isTauriRuntime} from "../runtime/isTauri";
import {ActiveAppInfo, AppProfile} from "../types";


type UseAppProfilesOptions = {
	profiles: AppProfile[]; onApplyProfile: (profile: AppProfile) => void; activeAppOverride?: ActiveAppInfo | null;
};

const POLL_INTERVAL = 500;
const WINDOW_TITLE_REFRESH_MS = 1500;
const OWN_PROCESS_NAMES = new Set(["speechdesk", "speechdesk.exe"]);

const isSpeechDeskApp = (app: ActiveAppInfo): boolean => {
	const appId = (app.app_id || "").toLowerCase();
	const processName = (app.process_name || "").toLowerCase();

	if (appId.includes("speechdesk")) {
		return true;
	}

	return OWN_PROCESS_NAMES.has(processName);
};

export const useAppProfiles = ({profiles, onApplyProfile, activeAppOverride = null}: UseAppProfilesOptions) => {
	const [activeApp, setActiveApp] = useState<ActiveAppInfo | null>(null);
	const lastAppliedProfileRef = useRef<string | null>(null);
	const activeAppRef = useRef<ActiveAppInfo | null>(null);
	const lastWindowTitleLookupRef = useRef<{ appKey: string; at: number }>({appKey: "", at: 0});

	useEffect(() => {
		if (!activeAppOverride) {
			return;
		}

		activeAppRef.current = activeAppOverride;
		setActiveApp(activeAppOverride);

		const profile = getMatchingProfile(profiles, activeAppOverride);
		if (!profile) {
			lastAppliedProfileRef.current = null;
			return;
		}

		const profileMatchKey = buildProfileApplicationKey(profile);
		if (lastAppliedProfileRef.current === profileMatchKey) {
			return;
		}

		lastAppliedProfileRef.current = profileMatchKey;
		onApplyProfile(profile);
	}, [activeAppOverride, onApplyProfile, profiles]);

	useEffect(() => {
		if (activeAppOverride) {
			return;
		}

		if (!isTauriRuntime()) {
			setActiveApp(null);
			activeAppRef.current = null;
			lastAppliedProfileRef.current = null;
			return;
		}

		let mounted = true;

		const tick = async () => {
			try {
				let next = await invoke<ActiveAppInfo>("get_active_app");
				if (!mounted) {
					return;
				}

				if (isSpeechDeskApp(next)) {
					return;
				}

				if (requiresWindowTitle(profiles, next)) {
					const appKey = normalize(next.app_id || next.process_name);
					const previousApp = activeAppRef.current;
					let windowTitle = previousApp && normalize(previousApp.app_id || previousApp.process_name) === appKey ? previousApp.window_title : undefined;

					if (shouldRefreshWindowTitle(windowTitle, appKey, lastWindowTitleLookupRef.current, Date.now())) {
						const fetchedTitle = await invoke<string | null>("get_active_window_title").catch(() => null);
						if (!mounted) {
							return;
						}

						windowTitle = fetchedTitle || undefined;
						lastWindowTitleLookupRef.current = {
							appKey, at: Date.now(),
						};
					}

					next = {
						...next, window_title: windowTitle,
					};
				}

				activeAppRef.current = next;
				setActiveApp(next);

				const profile = getMatchingProfile(profiles, next);
				if (!profile) {
					lastAppliedProfileRef.current = null;
					return;
				}

				const profileMatchKey = buildProfileApplicationKey(profile);
				if (lastAppliedProfileRef.current === profileMatchKey) {
					return;
				}

				lastAppliedProfileRef.current = profileMatchKey;
				onApplyProfile(profile);
			}
			catch {
				// Active app detection may fail on some systems/permissions; keep silent.
			}
		};

		const interval = setInterval(() => {
			void tick();
		}, POLL_INTERVAL);

		void tick();

		return () => {
			mounted = false;
			clearInterval(interval);
		};
	}, [activeAppOverride, onApplyProfile, profiles]);

	return {
		activeApp,
	};
};

const getMatchingProfile = (profiles: AppProfile[], activeApp: ActiveAppInfo): AppProfile | null => {
	const key = normalize(activeApp.app_id || activeApp.process_name);
	if (!key) {
		return null;
	}

	const title = normalize(activeApp.window_title || "");
	const matches = profiles.filter((profile) => {
		const profileAppKey = normalize(profile.matcher?.appKey || profile.key);
		if (profileAppKey !== key) {
			return false;
		}

		const titleRule = normalize(profile.matcher?.titleContains || "");
		if (!titleRule) {
			return true;
		}

		return title.includes(titleRule);
	});

	if (matches.length === 0) {
		return null;
	}

	matches.sort((a, b) => profileSpecificity(b) - profileSpecificity(a));
	return matches[0];
};

const requiresWindowTitle = (profiles: AppProfile[], activeApp: ActiveAppInfo): boolean => {
	const key = normalize(activeApp.app_id || activeApp.process_name);
	if (!key) {
		return false;
	}

	return profiles.some((profile) => normalize(profile.matcher?.appKey || profile.key) === key && Boolean(normalize(profile.matcher?.titleContains || "")));
};

const shouldRefreshWindowTitle = (
	currentTitle: string | undefined,
	appKey: string,
	lastLookup: { appKey: string; at: number },
	now: number,
): boolean => {
	if (!currentTitle) {
		return true;
	}

	if (lastLookup.appKey !== appKey) {
		return true;
	}

	return now - lastLookup.at >= WINDOW_TITLE_REFRESH_MS;
};

const profileSpecificity = (profile: AppProfile): number => {
	const title = (profile.matcher?.titleContains || "").trim();
	if (!title) {
		return 0;
	}

	return title.length;
};

const buildProfileApplicationKey = (profile: AppProfile): string => {
	return [
		normalize(profile.matcher?.appKey || profile.key),
		normalize(profile.matcher?.titleContains || ""),
		profile.provider,
		normalize(profile.language),
		profile.inkMode ? "1" : "0",
		profile.confidenceHighlight ? "1" : "0",
		profile.privateMode ? "1" : "0",
		profile.systemFallbackEnabled ? "1" : "0",
	].join("|");
};

const normalize = (value: string): string => {
	return value.trim().toLowerCase();
};
