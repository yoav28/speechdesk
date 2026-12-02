export type SystemSpeechErrorKind =
	| "unavailable"
	| "no-speech"
	| "audio-capture"
	| "language-not-supported"
	| "network"
	| "aborted"
	| "unknown";

const normalize = (value: string): string => value.trim().toLowerCase();

export const getSystemSpeechErrorKind = (value?: string | null): SystemSpeechErrorKind => {
	const lowered = normalize(value || "");

	if (
		lowered.includes("permission check has failed")
		|| lowered.includes("service-not-allowed")
		|| lowered.includes("not-allowed")
	) {
		return "unavailable";
	}

	if (lowered.includes("no-speech") || lowered.includes("no speech detected")) {
		return "no-speech";
	}

	if (lowered.includes("audio-capture") || lowered.includes("audio capture")) {
		return "audio-capture";
	}

	if (lowered.includes("language-not-supported") || lowered.includes("language not supported")) {
		return "language-not-supported";
	}

	if (lowered.includes("network")) {
		return "network";
	}

	if (lowered.includes("aborted")) {
		return "aborted";
	}

	return "unknown";
};

export const getSystemSpeechErrorMessage = (value: string, unavailableMessage: string): string => {
	const kind = getSystemSpeechErrorKind(value);

	switch (kind) {
		case "unavailable":
			return unavailableMessage;
		case "no-speech":
			return "No speech detected. Speak again and make sure your OS default microphone is active.";
		case "audio-capture":
			return "Speech recognition could not capture audio. Check your OS default microphone and try again.";
		case "language-not-supported":
			return "Local speech does not support the selected language in this runtime.";
		case "network":
			return "Local speech could not reach the speech service. Check connectivity and try again.";
		case "aborted":
			return "Local speech stopped before it could finish listening. Try again.";
		default:
			return value.trim() || "Unknown local speech error";
	}
};

export const isRecoverableSystemSpeechError = (value?: string | null): boolean => {
	const kind = getSystemSpeechErrorKind(value);
	return kind === "no-speech" || kind === "aborted";
};
