import {invoke} from "@tauri-apps/api/core";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {createSttClient} from "./stt/provider";
import {ReplacementRule, TextItem, TextType} from "./types";
import {RealtimeConnectionState, RealtimeSessionStartResult, SpeechmaticsSessionAuth, SttProviderId} from "./stt/types";
import {getProviderDisplayName} from "./stt/providerDisplay";
import {applyReplacementRulesToPreview, applyReplacementRulesToTokens} from "./text/replacements";


type UseTranscriptionOptions = {
	provider: SttProviderId; getSpeechmaticsAuth?: () => Promise<SpeechmaticsSessionAuth>; replacementRules?: ReplacementRule[];
};

type TranscriptionSnapshot = {
	currentText: TextType;
	previewText: string;
};

const missingProviderCredential = (provider: SttProviderId) => async () => {
	throw new Error(`${getProviderDisplayName(provider)} credentials are not configured`);
};

export const useTranscription = (options: UseTranscriptionOptions) => {
	const activeProvider = options.provider;
	const [currentText, setCurrentText] = useState<TextType>([]);
	const [previewText, setPreviewText] = useState("");
	const [inkMode, setInkMode] = useState(false);
	const [connectionState, setConnectionState] = useState<RealtimeConnectionState>("idle");
	const [lastError, setLastError] = useState<string | undefined>(undefined);

	const currentTextRef = useRef<TextType>([]);
	const previewTextRef = useRef("");
	const inkModeRef = useRef(false);
	const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
	const speechmaticsAuthRef = useRef<() => Promise<SpeechmaticsSessionAuth>>(missingProviderCredential("speechmatics"));
	const replacementRulesRef = useRef<ReplacementRule[]>([]);

	useEffect(() => {
		speechmaticsAuthRef.current = options.getSpeechmaticsAuth || missingProviderCredential("speechmatics");
	}, [options.getSpeechmaticsAuth]);

	useEffect(() => {
		replacementRulesRef.current = options.replacementRules || [];
	}, [options.replacementRules]);

	const client = useMemo(() => {
		return createSttClient(activeProvider, {
			getSpeechmaticsAuth: () => speechmaticsAuthRef.current(),
		});
	}, [activeProvider]);

	const enqueueWrite = useCallback((tokens: TextItem[], existingText: TextType) => {
		writeQueueRef.current = writeQueueRef.current.then(() => writeTokens(tokens, existingText)).catch((error) => {
			console.error("Failed to write text via ink mode:", error);
		});
	}, []);

	useEffect(() => {
		client.onEvent((event) => {
			if (event.kind === "partial") {
				const nextPreviewText = applyReplacementRulesToPreview(event.text, replacementRulesRef.current);
				previewTextRef.current = nextPreviewText;
				setPreviewText(nextPreviewText);
				return;
			}

			previewTextRef.current = "";
			setPreviewText("");
			setCurrentText((prev) => {
				const baseTokens = event.tokens.map((token) => ({...token} as TextItem));
				const transformedTokens = applyReplacementRulesToTokens(baseTokens, replacementRulesRef.current);
				const next = [...prev, ...transformedTokens.map((token) => ({...token}))];
				currentTextRef.current = next;

				if (inkModeRef.current) {
					enqueueWrite(transformedTokens, prev);
				}

				return next;
			});
		});

		client.onError((error) => {
			setConnectionState("error");
			setLastError(error.message);
			if (activeProvider === "system") {
				console.warn("Local speech unavailable:", error);
				return;
			}

			console.error("Realtime transcription error:", error);
		});

		client.onStateChange((state) => {
			setConnectionState(state);
			setLastError((previous) => {
				if (state === "error" || state === "closed") {
					return previous;
				}

				return undefined;
			});
		});

		return () => {
			client.stop().catch(() => {});
		};
	}, [client, enqueueWrite]);

	useEffect(() => {
		currentTextRef.current = currentText;
	}, [currentText]);

	useEffect(() => {
		inkModeRef.current = inkMode;
	}, [inkMode]);

	const clearText = useCallback(() => {
		setCurrentText([]);
		setPreviewText("");
		currentTextRef.current = [];
		previewTextRef.current = "";
	}, []);

	const applySnapshot = useCallback((snapshot: TranscriptionSnapshot) => {
		const nextCurrentText = snapshot.currentText.map((item) => ({...item}));
		setCurrentText(nextCurrentText);
		setPreviewText(snapshot.previewText);
		currentTextRef.current = nextCurrentText;
		previewTextRef.current = snapshot.previewText;
	}, []);

	const getSnapshot = useCallback((): TranscriptionSnapshot => ({
		currentText: currentTextRef.current.map((item) => ({...item})),
		previewText: previewTextRef.current,
	}), []);

	const copy = useCallback(() => {
		const text = displayText(currentTextRef.current);

		if (!text) {
			return;
		}

		navigator.clipboard.writeText(text).catch((err) => {
			console.error("Failed to copy text:", err);
		});
	}, []);

	const startTranscription = useCallback(async (language: string): Promise<RealtimeSessionStartResult> => {
		setConnectionState("connecting");
		setLastError(undefined);
		return await client.start({
			language, sampleRate: 16000,
		});
	}, [client]);

	const stopTranscription = useCallback(async () => {
		await client.stop();
		setLastError(undefined);
		setConnectionState("idle");
	}, [client]);

	const sendAudio = useCallback((chunk: Float32Array) => {
		client.sendAudio(chunk);
	}, [client]);

	return {
		provider: activeProvider, connectionState, lastError, currentText, previewText, clearText, copy, inkMode, setInkMode, startTranscription,
		stopTranscription, sendAudio, applySnapshot, getSnapshot,
	};
};

const writeTokens = async (tokens: TextItem[], existingText: TextType): Promise<void> => {
	const firstNeedsSpace = tokens[0]?.type === "word" && shouldInsertSpaceBeforeWord(existingText[existingText.length - 1]);

	if (firstNeedsSpace) {
		await invoke("write_space");
	}

	for (let i = 0; i < tokens.length; i += 1) {
		const token = tokens[i];
		if (!token) {
			continue;
		}

		if (i > 0 && token.type === "word" && shouldInsertSpaceBeforeWord(tokens[i - 1])) {
			await invoke("write_space");
		}

		await invoke("write_text", {text: token.content});
	}
};

const shouldInsertSpaceBeforeWord = (previous?: TextItem): boolean => {
	if (!previous) {
		return false;
	}

	if (previous.type === "word") {
		return true;
	}

	return [".", "!", "?", ",", ";", ":"].includes(previous.content);
};

export const displayText = (text: TextType): string => {
	let out = "";

	for (const item of text) {
		if (item.content === "\n") {
			out = out.trimEnd() + "\n";
			continue;
		}

		if (item.type === "word") {
			if (out && !out.endsWith("\n") && !out.endsWith(" ")) {
				out += " ";
			}
			out += item.content;
			continue;
		}

		out += item.content;
	}

	return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
};

export const buildTranscriptText = (currentText: TextType, previewText: string): string => {
	const finalized = displayText(currentText);
	return finalized + (previewText ? (finalized ? " " : "") + previewText : "");
};
