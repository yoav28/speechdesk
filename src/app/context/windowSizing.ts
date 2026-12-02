import {currentMonitor, LogicalSize, primaryMonitor} from "@tauri-apps/api/window";


const NORMAL_WINDOW_SCALE = 0.7;

export const COMPACT_WINDOW_SIZE = {
	width: 360, height: 136, minWidth: 320, minHeight: 120,
} as const;

const FALLBACK_NORMAL_WINDOW_SIZE = {
	width: 1180, height: 720, minWidth: 960, minHeight: 620,
} as const;

const roundSize = (value: number): number => Math.max(1, Math.round(value));

export const getCompactWindowSize = (): LogicalSize => {
	return new LogicalSize(COMPACT_WINDOW_SIZE.width, COMPACT_WINDOW_SIZE.height);
};

export const getCompactWindowMinSize = (): LogicalSize => {
	return new LogicalSize(COMPACT_WINDOW_SIZE.minWidth, COMPACT_WINDOW_SIZE.minHeight);
};

const getScreenFallbackSize = () => {
	if (typeof window === "undefined") {
		return FALLBACK_NORMAL_WINDOW_SIZE;
	}

	const width = window.screen.availWidth || FALLBACK_NORMAL_WINDOW_SIZE.width;
	const height = window.screen.availHeight || FALLBACK_NORMAL_WINDOW_SIZE.height;

	return {
		width: roundSize(width * NORMAL_WINDOW_SCALE), height: roundSize(height * NORMAL_WINDOW_SCALE),
		minWidth: Math.min(FALLBACK_NORMAL_WINDOW_SIZE.minWidth, roundSize(width)),
		minHeight: Math.min(FALLBACK_NORMAL_WINDOW_SIZE.minHeight, roundSize(height)),
	};
};

export const getNormalWindowSizing = async (): Promise<{
	size: LogicalSize; minSize: LogicalSize;
}> => {
	const monitor = (await currentMonitor()) ?? (await primaryMonitor());

	if (!monitor) {
		const fallback = getScreenFallbackSize();
		return {
			size: new LogicalSize(fallback.width, fallback.height), minSize: new LogicalSize(fallback.minWidth, fallback.minHeight),
		};
	}

	const logicalWidth = monitor.size.width / monitor.scaleFactor;
	const logicalHeight = monitor.size.height / monitor.scaleFactor;
	const width = roundSize(logicalWidth * NORMAL_WINDOW_SCALE);
	const height = roundSize(logicalHeight * NORMAL_WINDOW_SCALE);

	return {
		size: new LogicalSize(width, height),
		minSize: new LogicalSize(Math.min(FALLBACK_NORMAL_WINDOW_SIZE.minWidth, width), Math.min(FALLBACK_NORMAL_WINDOW_SIZE.minHeight, height),),
	};
};
