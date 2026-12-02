import {type RealtimeErrorHandler, type RealtimeEventHandler, type RealtimeSessionConfig, type RealtimeSessionStartResult, type RealtimeStateHandler, type RealtimeSttClient, type TranscriptToken,} from "./types";
import {getSystemSpeechErrorMessage, isRecoverableSystemSpeechError} from "./systemSpeechErrors";


type SpeechRecognitionAlternativeLike = {
	transcript?: string; confidence?: number;
};

type SpeechRecognitionResultLike = {
	isFinal?: boolean; length: number; [index: number]: SpeechRecognitionAlternativeLike;
};

type SpeechRecognitionEventLike = Event & {
	resultIndex?: number; results?: ArrayLike<SpeechRecognitionResultLike>; error?: string; message?: string;
};

type SpeechRecognitionLike = EventTarget & {
	continuous: boolean; interimResults: boolean; lang: string; maxAlternatives: number; onstart: ((event: Event) => void) | null;
	onend: ((event: Event) => void) | null; onerror: ((event: SpeechRecognitionEventLike) => void) | null;
	onresult: ((event: SpeechRecognitionEventLike) => void) | null; start: () => void; stop: () => void; abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechWindow = Window & {
	SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const MAC_SPEECH_UNAVAILABLE_MESSAGE = "Local speech is unavailable. Enable Siri and Speech Recognition in macOS settings or switch providers.";
const WINDOWS_SPEECH_UNAVAILABLE_MESSAGE = "Local speech is unavailable in this WebView2 runtime.";
const UNSUPPORTED_PLATFORM_MESSAGE = "Local speech is not supported on this operating system.";
const STOP_WAIT_TIMEOUT_MS = 1000;


export class WebSpeechClient implements RealtimeSttClient {
	private recognition: SpeechRecognitionLike | null = null;

	private closedByUser = false;

	private started = false;

	private lastConfig: RealtimeSessionConfig | null = null;

	private restartOnEnd = false;

	private stopWaitResolver: (() => void) | null = null;

	private stopWaitTimer: ReturnType<typeof globalThis.setTimeout> | null = null;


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
		this.stateHandler("connecting");
		this.closedByUser = false;
		this.started = false;
		this.lastConfig = {...config};
		this.restartOnEnd = false;

		await this.startRecognition(config);

		return {};
	}


	async stop(): Promise<void> {
		this.closedByUser = true;
		this.started = false;
		this.restartOnEnd = false;
		this.finishStopWait();

		const recognition = this.recognition;
		if (!recognition) {
			this.stateHandler("closed");
			return;
		}

		await new Promise<void>((resolve) => {
			this.stopWaitResolver = resolve;
			this.stopWaitTimer = globalThis.setTimeout(() => {
				if (this.recognition === recognition) {
					this.recognition = null;
				}

				this.stateHandler("closed");
				this.finishStopWait();
			}, STOP_WAIT_TIMEOUT_MS);

			try {
				recognition.stop();
			}
			catch {
				try {
					recognition.abort();
				}
				catch {
					if (this.recognition === recognition) {
						this.recognition = null;
					}

					this.stateHandler("closed");
					this.finishStopWait();
				}
			}
		});
	}


	sendAudio(_chunk: Float32Array): void {
		// System webview speech APIs own microphone capture.
	}


	private eventHandler: RealtimeEventHandler = () => {};


	private errorHandler: RealtimeErrorHandler = () => {};


	private stateHandler: RealtimeStateHandler = () => {};


	private async startRecognition(config: RealtimeSessionConfig): Promise<void> {
		const Recognition = resolveSpeechRecognitionConstructor();
		if (!Recognition) {
			const error = new Error(getSpeechUnavailableMessage());
			this.stateHandler("error");
			this.errorHandler(error);
			throw error;
		}

		const recognition = new Recognition();
		this.recognition = recognition;
		recognition.continuous = true;
		recognition.interimResults = true;
		recognition.maxAlternatives = 1;
		recognition.lang = mapLanguageToLocale(config.language);

		await new Promise<void>((resolve, reject) => {
			recognition.onstart = () => {
				this.started = true;
				this.stateHandler("open");
				resolve();
			};

			recognition.onresult = (event) => {
				const results = parseRecognitionResults(event);
				if (results.finalText) {
					this.eventHandler({
						kind: "final", text: results.finalText, tokens: results.finalTokens,
					});
				}

				this.eventHandler({
					kind: "partial", text: results.partialText, tokens: results.partialTokens,
				});
			};

			recognition.onerror = (event) => {
				const parsed = normalizeSpeechError(event);
				if (!this.closedByUser && this.started && isRecoverableSystemSpeechError(parsed.message)) {
					this.restartOnEnd = true;
					this.stateHandler("reconnecting");
					return;
				}

				this.stateHandler("error");
				this.errorHandler(parsed);

				if (!this.started) {
					reject(parsed);
				}
			};

			recognition.onend = () => {
				this.recognition = null;
				const wasStarted = this.started;
				this.started = false;

				if (this.closedByUser) {
					this.stateHandler("closed");
					this.finishStopWait();
					return;
				}

				if (this.restartOnEnd && this.lastConfig) {
					this.restartOnEnd = false;
					void this.restartRecognition();
					this.finishStopWait();
					return;
				}

				if (!wasStarted) {
					this.finishStopWait();
					return;
				}

				this.stateHandler("closed");
				this.finishStopWait();
			};

			try {
				recognition.start();
			}
			catch (error) {
				const parsed = normalizeSpeechError(error);
				this.recognition = null;
				this.stateHandler("error");
				this.errorHandler(parsed);
				reject(parsed);
			}
		});
	}


	private async restartRecognition(): Promise<void> {
		const config = this.lastConfig;
		if (this.closedByUser || !config || this.recognition) {
			return;
		}

		try {
			await this.startRecognition(config);
		}
		catch {
			// startRecognition already surfaces the terminal error state.
		}
	}


	private finishStopWait(): void {
		if (this.stopWaitTimer !== null) {
			globalThis.clearTimeout(this.stopWaitTimer);
			this.stopWaitTimer = null;
		}

		const resolve = this.stopWaitResolver;
		this.stopWaitResolver = null;
		resolve?.();
	}
}


const resolveSpeechRecognitionConstructor = (): SpeechRecognitionConstructor | null => {
	if (typeof window === "undefined") {
		return null;
	}

	const speechWindow = window as SpeechWindow;
	if (isMacOS()) {
		return speechWindow.webkitSpeechRecognition || speechWindow.SpeechRecognition || null;
	}

	if (isWindows()) {
		return speechWindow.SpeechRecognition || null;
	}

	return null;
};

const isMacOS = (): boolean => {
	return /mac/i.test(navigator.platform || navigator.userAgent);
};

const isWindows = (): boolean => {
	return /win/i.test(navigator.platform || navigator.userAgent);
};

const getSpeechUnavailableMessage = (): string => {
	if (isMacOS()) {
		return MAC_SPEECH_UNAVAILABLE_MESSAGE;
	}

	if (isWindows()) {
		return WINDOWS_SPEECH_UNAVAILABLE_MESSAGE;
	}

	return UNSUPPORTED_PLATFORM_MESSAGE;
};

export const isSystemSpeechRecognitionAvailable = (): boolean => resolveSpeechRecognitionConstructor() !== null;

export const getSystemSpeechUnavailableMessage = (): string => getSpeechUnavailableMessage();

const mapLanguageToLocale = (language: string): string => {
	if (language === "en") {
		return "en-US";
	}

	if (language === "es") {
		return "es-ES";
	}

	if (language === "fr") {
		return "fr-FR";
	}

	return language;
};

const parseRecognitionResults = (event: SpeechRecognitionEventLike): {
	finalText: string; finalTokens: TranscriptToken[]; partialText: string; partialTokens: TranscriptToken[];
} => {
	const results = event.results ? Array.from(event.results) : [];
	const startIndex = event.resultIndex ?? 0;
	const changedResults = results.slice(startIndex);
	const finalAlternatives = changedResults.filter((result) => result.isFinal);
	const partialAlternatives = changedResults.filter((result) => !result.isFinal);

	const finalText = finalAlternatives.map((result) => String(result[0]?.transcript || "").trim()).filter(Boolean).join(" ").trim();

	const partialText = partialAlternatives.map((result) => String(result[0]?.transcript || "").trim()).filter(Boolean).join(" ").trim();

	return {
		finalText, finalTokens: finalText ? toTokens(finalText, finalAlternatives[0]?.[0]?.confidence) : [], partialText,
		partialTokens: partialText ? toTokens(partialText, partialAlternatives[0]?.[0]?.confidence) : [],
	};
};

const toTokens = (text: string, confidence?: number): TranscriptToken[] => {
	const source = String(text || "").trim();
	if (!source) {
		return [];
	}

	const pieces = source.match(/[\w\u00C0-\u024F\u0370-\u1EFF']+|[^\s\w]/g) || [];
	return pieces.map((piece) => ({
		type: /^[\w\u00C0-\u024F\u0370-\u1EFF']+$/.test(piece) ? "word" : "punctuation", content: piece, confidence,
	}));
};

const normalizeSpeechError = (error: unknown): Error => {
	if (error instanceof Error) {
		return toSpeechError(error.message);
	}

	if (error && typeof error === "object") {
		const candidate = error as { error?: unknown; message?: unknown };
		if (typeof candidate.message === "string" && candidate.message.trim()) {
			return toSpeechError(candidate.message);
		}

		if (typeof candidate.error === "string" && candidate.error.trim()) {
			return toSpeechError(candidate.error);
		}
	}

	if (typeof error === "string" && error.trim()) {
		return toSpeechError(error);
	}

	return new Error("Unknown local speech error");
};

const toSpeechError = (message: string): Error => {
	const value = message.trim();
	return new Error(getSystemSpeechErrorMessage(value, getSpeechUnavailableMessage()));
};
