import {ExportFormat} from "../types";
import {SttProviderId} from "../stt/types";
import {getProviderDisplayName} from "../stt/providerDisplay";


type BuildContentOptions = {
	text: string; provider: SttProviderId; language: string; format: ExportFormat; createdAt: Date;
};

export const getFormatExtension = (format: ExportFormat): string => {
	if (format === "txt") return "txt";
	if (format === "md") return "md";
	if (format === "srt") return "srt";
	return "json";
};

export const getFormatLabel = (format: ExportFormat): string => {
	if (format === "txt") return "Text";
	if (format === "md") return "Markdown";
	if (format === "srt") return "SubRip";
	return "JSON";
};

export const buildExportContent = ({
	text, provider, language, format, createdAt,
}: BuildContentOptions): string => {
	if (format === "txt") {
		return text;
	}

	if (format === "md") {
		return `# SpeechDesk Transcript\n\n- Provider: ${getProviderDisplayName(provider)}\n- Language: ${language}\n- Created: ${createdAt.toISOString()}\n\n${text}`;
	}

	if (format === "json") {
		return JSON.stringify({
			provider, providerDisplay: getProviderDisplayName(provider), language, createdAt: createdAt.toISOString(), text,
		}, null, 2,);
	}

	return toSrt(text);
};

const toSrt = (text: string): string => {
	const chunks = splitIntoCueChunks(text, 12);
	if (chunks.length === 0) {
		return "";
	}

	const wordsPerSecond = 2.8;
	let cursorSeconds = 0;
	const blocks: string[] = [];

	for (let index = 0; index < chunks.length; index += 1) {
		const chunk = chunks[index];
		const words = chunk.split(/\s+/).filter(Boolean).length;
		const durationSeconds = Math.max(1, words / wordsPerSecond);

		const start = formatSrtTime(cursorSeconds);
		const end = formatSrtTime(cursorSeconds + durationSeconds);
		blocks.push(`${index + 1}\n${start} --> ${end}\n${chunk}`);
		cursorSeconds += durationSeconds;
	}

	return blocks.join("\n\n");
};

const splitIntoCueChunks = (text: string, maxWords: number): string[] => {
	const cleaned = text.split(/\n+/).map((line) => line.trim()).filter(Boolean).join(" ");
	if (!cleaned) {
		return [];
	}

	const sentences = cleaned.match(/[^.!?]+[.!?]?/g) || [cleaned];
	const chunks: string[] = [];

	for (const sentence of sentences) {
		const words = sentence.trim().split(/\s+/).filter(Boolean);
		if (words.length === 0) {
			continue;
		}

		for (let index = 0; index < words.length; index += maxWords) {
			const part = words.slice(index, index + maxWords).join(" ").trim();
			if (part) {
				chunks.push(part);
			}
		}
	}

	return chunks;
};

const formatSrtTime = (secondsTotal: number): string => {
	const ms = Math.max(0, Math.round(secondsTotal * 1000));
	const hours = Math.floor(ms / 3_600_000);
	const minutes = Math.floor((ms % 3_600_000) / 60_000);
	const seconds = Math.floor((ms % 60_000) / 1000);
	const millis = ms % 1000;

	return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${String(millis).padStart(3, "0")}`;
};

const pad = (value: number): string => String(value).padStart(2, "0");
