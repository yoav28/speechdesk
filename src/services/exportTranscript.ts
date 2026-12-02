import {invoke} from "@tauri-apps/api/core";
import {save} from "@tauri-apps/plugin-dialog";
import {ExportFormat} from "../types";
import {SttProviderId} from "../stt/types";
import {buildExportContent, getFormatExtension, getFormatLabel} from "./exportFormats";
import {isTauriRuntime} from "../runtime/isTauri";


type ExportPayload = {
	text: string; provider: SttProviderId; language: string; format: ExportFormat;
};

export const exportTranscript = async ({text, provider, language, format}: ExportPayload): Promise<boolean> => {
	const now = new Date();
	const stamp = now.toISOString().replace(/[.:]/g, "-");
	const extension = getFormatExtension(format);
	const defaultName = `speechdesk-${stamp}.${extension}`;
	const content = buildExportContent({
		text, provider, language, format, createdAt: now,
	});

	if (!isTauriRuntime()) {
		downloadInBrowser(content, defaultName, format);
		return true;
	}

	const selected = await save({
		defaultPath: defaultName, filters: [{
			name: getFormatLabel(format), extensions: [extension],
		}],
	});

	const path = normalizeSavePath(selected);
	if (!path) {
		return false;
	}

	await invoke("export_text_file", {
		path, content,
	});
	return true;
};

const downloadInBrowser = (content: string, filename: string, format: ExportFormat): void => {
	const blob = new Blob([content], {type: getExportMimeType(format)});
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = filename;
	anchor.style.display = "none";
	document.body.append(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(url);
};

const getExportMimeType = (format: ExportFormat): string => {
	if (format === "json") {
		return "application/json;charset=utf-8";
	}

	if (format === "md") {
		return "text/markdown;charset=utf-8";
	}

	if (format === "srt") {
		return "application/x-subrip;charset=utf-8";
	}

	return "text/plain;charset=utf-8";
};

const normalizeSavePath = (value: string | string[] | null): string | null => {
	if (!value) {
		return null;
	}

	const raw = Array.isArray(value) ? value[0] : value;
	if (!raw) {
		return null;
	}

	if (raw.startsWith("file://")) {
		try {
			const parsed = decodeURIComponent(new URL(raw).pathname);
			if (/^\/[A-Za-z]:\//.test(parsed)) {
				return parsed.slice(1);
			}

			return parsed;
		}
		catch {
			return raw.replace(/^file:\/\//, "");
		}
	}

	return raw;
};
