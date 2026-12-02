import {BaseDirectory, exists, readTextFile} from "@tauri-apps/plugin-fs";
import {isTauriRuntime} from "../runtime/isTauri.ts";
import {ActiveAppInfo, TextItem, TextType} from "../types.tsx";

const APP_DATA_DIRECTORY = BaseDirectory.AppData;
const SCREENSHOT_STATE_FILE_NAME = "screenshot_state.json";
const TOKEN_REGEX = /[\p{L}\p{N}']+|[^\s\p{L}\p{N}]/gu;

export type ScreenshotState = {
	activeApp: ActiveAppInfo | null;
	writeMode?: boolean;
	transcript: {
		currentText: TextType;
		previewText: string;
	} | null;
};

export const loadScreenshotState = async (): Promise<ScreenshotState | null> => {
	if (!isTauriRuntime()) {
		return null;
	}

	try {
		if (!await exists(SCREENSHOT_STATE_FILE_NAME, {baseDir: APP_DATA_DIRECTORY})) {
			return null;
		}

		const content = await readTextFile(SCREENSHOT_STATE_FILE_NAME, {baseDir: APP_DATA_DIRECTORY});
		return parseScreenshotState(JSON.parse(content));
	}
	catch (error) {
		console.error("Failed to load screenshot state:", error);
		return null;
	}
};

const parseScreenshotState = (value: unknown): ScreenshotState | null => {
	if (!value || typeof value !== "object") {
		return null;
	}

	const candidate = value as {
		activeApp?: unknown;
		writeMode?: unknown;
		transcript?: {
			text?: unknown;
			preview?: unknown;
		} | null;
	};
	const text = typeof candidate.transcript?.text === "string" ? candidate.transcript.text.trim() : "";
	const previewText = typeof candidate.transcript?.preview === "string" ? candidate.transcript.preview : "";

	return {
		activeApp: parseActiveApp(candidate.activeApp),
		writeMode: typeof candidate.writeMode === "boolean" ? candidate.writeMode : undefined,
		transcript: text || previewText
			? {
				currentText: tokenizeTranscript(text),
				previewText,
			}
			: null,
	};
};

const parseActiveApp = (value: unknown): ActiveAppInfo | null => {
	if (!value || typeof value !== "object") {
		return null;
	}

	const candidate = value as {
		app_id?: unknown;
		process_name?: unknown;
		window_title?: unknown;
	};
	const processName = typeof candidate.process_name === "string" ? candidate.process_name.trim() : "";
	if (!processName) {
		return null;
	}

	return {
		app_id: typeof candidate.app_id === "string" && candidate.app_id.trim() ? candidate.app_id.trim() : undefined,
		process_name: processName,
		window_title: typeof candidate.window_title === "string" && candidate.window_title.trim() ? candidate.window_title.trim() : undefined,
	};
};

const tokenizeTranscript = (text: string): TextType => {
	const pieces = text.match(TOKEN_REGEX) || [];
	return pieces.map((piece) => ({
		type: isWord(piece) ? "word" : "punctuation",
		content: piece,
	} satisfies TextItem));
};

const isWord = (value: string): boolean => {
	return /^[\p{L}\p{N}']+$/u.test(value);
};
