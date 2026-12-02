export type SttProviderId = "speechmatics" | "system";

export type TranscriptToken = {
	type: "word" | "punctuation"; content: string; confidence?: number;
};

export type TranscriptEvent = {
	kind: "partial" | "final"; tokens: TranscriptToken[]; text: string;
};

export type RealtimeSessionConfig = {
	language: string; sampleRate: number;
};

export type RealtimeConnectionState = | "idle" | "connecting" | "open" | "reconnecting" | "closed" | "error";
export type SpeechmaticsSessionAuth = {
	token: string; keyName?: string;
};
export type RealtimeSessionStartResult = {
	apiName?: string;
};

export type RealtimeEventHandler = (event: TranscriptEvent) => void;
export type RealtimeErrorHandler = (error: Error) => void;
export type RealtimeStateHandler = (state: RealtimeConnectionState) => void;


export interface RealtimeSttClient {
	start(config: RealtimeSessionConfig): Promise<RealtimeSessionStartResult>;


	stop(): Promise<void>;


	sendAudio(chunk: Float32Array): void;


	onEvent(handler: RealtimeEventHandler): void;


	onError(handler: RealtimeErrorHandler): void;


	onStateChange(handler: RealtimeStateHandler): void;
}
