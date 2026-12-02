import {SttProviderId} from "./stt/types.ts";


export type TextItem = {
	type: "word" | "punctuation", content: string, confidence?: number,
};

export type TextType = TextItem[];

export type Devices = {
	devices: MediaDeviceInfo[]; selectedDevice: MediaDeviceInfo | null;
};

export type ExportFormat = "txt" | "md" | "srt" | "json";

export type HotkeyMode = "toggle" | "hold";
export type SilenceAction = "pause" | "stop";
export type SilenceSensitivity = "low" | "medium" | "high";

export type ReplacementRule = {
	id: string; source: string; target: string; matchCase: boolean;
};

export type ActiveAppInfo = {
	app_id?: string; process_name: string; window_title?: string;
};

export type AppProfile = {
	key: string; label: string; matcher: {
		appKey: string; titleContains?: string;
	}; provider: SttProviderId; language: string; inkMode: boolean; confidenceHighlight: boolean; privateMode: boolean; systemFallbackEnabled: boolean;
};
export type HistoryItem = {
	id: string; text: string; timestamp: number; appName?: string; pinned: boolean; tags: string[];
};

export type HistoryQuery = {
	search?: string; limit?: number; offset?: number; pinnedOnly?: boolean;
};

export type HistorySettings = {
	retentionDays: number; maxItems: number;
};

export type UsageSession = {
	id: string; startedAt: number; endedAt: number; durationMs: number; provider: SttProviderId; apiName?: string;
};

export type UsageSummary = {
	totalDurationMs: number; totalSessionCount: number; speechmaticsDurationMs: number; systemDurationMs: number;
};
