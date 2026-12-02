import {type AddPartialTranscript, type AddTranscript, RealtimeClient, type RealtimeServerMessage, type RecognitionResult,} from "@speechmatics/real-time-client";
import {type RealtimeConnectionState, type RealtimeErrorHandler, type RealtimeEventHandler, type RealtimeSessionConfig, type RealtimeSessionStartResult, type RealtimeStateHandler, type RealtimeSttClient, type SpeechmaticsSessionAuth, type TranscriptToken,} from "./types";
import {getProviderDisplayName} from "./providerDisplay";


type AuthProvider = () => Promise<SpeechmaticsSessionAuth>;


export class SpeechmaticsClient implements RealtimeSttClient {
	private readonly client: RealtimeClient;

	private readonly getAuth: AuthProvider;


	constructor(getAuth: AuthProvider) {
		this.getAuth = getAuth;
		this.client = new RealtimeClient({appId: "SpeechDesk"});

		this.client.addEventListener("receiveMessage", (event: MessageEvent<RealtimeServerMessage>) => {
			this.handleMessage(event.data);
		});
		this.client.addEventListener("socketStateChange", (event: Event) => {
			const socketEvent = event as Event & { socketState?: string };
			this.stateHandler(mapSocketState(socketEvent.socketState));
		});
	}


	onEvent(handler: RealtimeEventHandler): void {
		this.eventHandler = handler;
	}


	onError(handler: RealtimeErrorHandler): void {
		this.errorHandler = handler;
	}


	onStateChange(handler: RealtimeStateHandler): void {
		this.stateHandler = handler;
	}


	async start(config: RealtimeSessionConfig): Promise<RealtimeSessionStartResult> {
		try {
			this.stateHandler("connecting");
			const auth = await this.getAuth();
			await this.client.start(auth.token, {
				transcription_config: {
					language: config.language, max_delay: 1, enable_partials: true, operating_point: "enhanced",
				}, audio_format: {
					type: "raw", encoding: "pcm_f32le", sample_rate: config.sampleRate,
				},
			});
			this.stateHandler("open");
			return {
				apiName: normalizeOptionalString(auth.keyName),
			};
		}
		catch (error) {
			this.stateHandler("error");
			this.errorHandler(asError(error));
			throw error;
		}
	}


	async stop(): Promise<void> {
		if (!this.client.socketState || this.client.socketState === "closed") {
			return;
		}

		try {
			await this.client.stopRecognition();
			this.stateHandler("closed");
		}
		catch (error) {
			this.errorHandler(asError(error));
		}
	}


	sendAudio(chunk: Float32Array): void {
		if (this.client.socketState !== "open") {
			return;
		}

		this.client.sendAudio(chunk.buffer);
	}


	private eventHandler: RealtimeEventHandler = () => {};


	private errorHandler: RealtimeErrorHandler = () => {};


	private stateHandler: RealtimeStateHandler = () => {};


	private handleMessage(message: RealtimeServerMessage): void {
		if (message.message === "Error") {
			this.errorHandler(new Error(message.reason || `${getProviderDisplayName("speechmatics")} realtime error`));
			return;
		}

		if (message.message === "AddPartialTranscript") {
			this.eventHandler(toTranscriptEvent("partial", message));
			return;
		}

		if (message.message === "AddTranscript") {
			this.eventHandler(toTranscriptEvent("final", message));
		}
	}
}


const toTranscriptEvent = (kind: "partial" | "final", message: AddPartialTranscript | AddTranscript,) => {
	const tokens = parseTokens(message.results);
	const text = tokens.map((token) => (token.type === "word" ? ` ${token.content}` : token.content)).join("").trim();

	return {kind, tokens, text};
};

const parseTokens = (results: RecognitionResult[]): TranscriptToken[] => {
	return results.filter((result) => result.type === "word" || result.type === "punctuation").map((result) => {
		const firstAlt = result.alternatives?.slice().sort((a: { confidence: number }, b: {
			confidence: number
		}) => (b.confidence || 0) - (a.confidence || 0))[0];

		return {
			type: result.type, content: firstAlt?.content || "", confidence: firstAlt?.confidence,
		} as TranscriptToken;
	}).filter((token) => token.content.length > 0);
};

const asError = (error: unknown): Error => {
	if (error instanceof Error) {
		return error;
	}

	return new Error(typeof error === "string" ? error : "Unknown error");
};

const normalizeOptionalString = (value?: string): string | undefined => {
	const normalized = value?.trim();
	return normalized ? normalized : undefined;
};

const mapSocketState = (socketState?: string): RealtimeConnectionState => {
	if (socketState === "connecting") return "connecting";
	if (socketState === "open") return "open";
	if (socketState === "closing" || socketState === "closed") return "closed";

	return "idle";
};
