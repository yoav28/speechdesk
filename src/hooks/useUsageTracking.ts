import {invoke} from "@tauri-apps/api/core";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {isTauriRuntime} from "../runtime/isTauri";
import {SttProviderId} from "../stt/types";
import {UsageSession, UsageSummary} from "../types";
import {loadUsageSessions, saveUsageSessions} from "../services/usageStorage";


type ActiveUsageSession = {
	id: string; startedAt: number; provider: SttProviderId; apiName?: string;
};

export const useUsageTracking = () => {
	const [usageSessions, setUsageSessionsState] = useState<UsageSession[]>([]);
	const [activeUsageStartedAt, setActiveUsageStartedAt] = useState<number | null>(null);
	const [activeUsageDurationMs, setActiveUsageDurationMs] = useState(0);
	const sessionsRef = useRef<UsageSession[]>([]);
	const activeSessionRef = useRef<ActiveUsageSession | null>(null);

	useEffect(() => {
		let cancelled = false;

		void loadUsageSessions().then((loadedSessions) => {
			if (cancelled) {
				return;
			}

			const sortedSessions = sortUsageSessions(loadedSessions);
			sessionsRef.current = sortedSessions;
			setUsageSessionsState(sortedSessions);
		}).catch((error) => {
			console.error("Failed to initialize usage tracking:", error);
		});

		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		if (!activeUsageStartedAt) {
			setActiveUsageDurationMs(0);
			return;
		}

		const updateActiveUsageDuration = () => {
			const activeSession = activeSessionRef.current;
			if (!activeSession) {
				setActiveUsageDurationMs(0);
				return;
			}

			setActiveUsageDurationMs(Math.max(0, Date.now() - activeSession.startedAt));
		};

		updateActiveUsageDuration();
		const intervalId = window.setInterval(updateActiveUsageDuration, 1000);
		return () => window.clearInterval(intervalId);
	}, [activeUsageStartedAt]);

	const setUsageSessions = useCallback((nextSessions: UsageSession[]) => {
		const sortedSessions = sortUsageSessions(nextSessions);
		sessionsRef.current = sortedSessions;
		setUsageSessionsState(sortedSessions);
		saveUsageSessions(sortedSessions);
	}, []);

	const endUsageSession = useCallback(() => {
		const activeSession = activeSessionRef.current;
		if (!activeSession) {
			return;
		}

		activeSessionRef.current = null;
		setActiveUsageStartedAt(null);
		setActiveUsageDurationMs(0);
		const endedAt = Date.now();
		const durationMs = endedAt - activeSession.startedAt;
		if (durationMs <= 0) {
			return;
		}

		const completedSession = {
			...activeSession, endedAt, durationMs,
		};
		setUsageSessions([completedSession, ...sessionsRef.current]);
		reportSpeechmaticsSessionUsage(completedSession);
	}, [setUsageSessions]);

	const startUsageSession = useCallback((provider: SttProviderId, apiName?: string) => {
		endUsageSession();
		const nextSession = {
			id: createUsageSessionId(), startedAt: Date.now(), provider, apiName: normalizeOptionalString(apiName),
		};
		activeSessionRef.current = nextSession;
		setActiveUsageStartedAt(nextSession.startedAt);
		setActiveUsageDurationMs(0);
	}, [endUsageSession]);

	const clearUsageSessions = useCallback(() => {
		setUsageSessions([]);
		if (!activeSessionRef.current) {
			return;
		}

		const nextSession = {
			...activeSessionRef.current, id: createUsageSessionId(), startedAt: Date.now(),
		};
		activeSessionRef.current = nextSession;
		setActiveUsageStartedAt(nextSession.startedAt);
		setActiveUsageDurationMs(0);
	}, [setUsageSessions]);

	const usageSummary = useMemo(() => summarizeUsageSessions(usageSessions), [usageSessions]);

	return {
		usageSessions, usageSummary, startUsageSession, endUsageSession, clearUsageSessions, activeUsageStartedAt, activeUsageDurationMs,
	};
};

const createUsageSessionId = (): string => {
	return `usage_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
};

const normalizeOptionalString = (value?: string): string | undefined => {
	const normalized = value?.trim();
	return normalized ? normalized : undefined;
};

const sortUsageSessions = (sessions: UsageSession[]): UsageSession[] => {
	return [...sessions].sort((left, right) => right.endedAt - left.endedAt);
};

const summarizeUsageSessions = (sessions: UsageSession[]): UsageSummary => {
	let totalDurationMs = 0;
	let speechmaticsDurationMs = 0;
	let systemDurationMs = 0;

	for (const session of sessions) {
		totalDurationMs += session.durationMs;
		if (session.provider === "speechmatics") {
			speechmaticsDurationMs += session.durationMs;
			continue;
		}

		systemDurationMs += session.durationMs;
	}

	return {
		totalDurationMs, totalSessionCount: sessions.length, speechmaticsDurationMs, systemDurationMs,
	};
};

const reportSpeechmaticsSessionUsage = (session: UsageSession): void => {
	if (!isTauriRuntime() || session.provider !== "speechmatics" || !session.apiName || session.durationMs <= 0) {
		return;
	}

	void invoke("record_speechmatics_session_usage", {
		payload: {
			keyName: session.apiName,
			durationMs: session.durationMs,
		},
	}).catch((error) => {
		console.error("Failed to report Cloud session usage:", error);
	});
};
