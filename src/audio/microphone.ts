import {Devices} from "../types";


export const requestMicrophoneAccess = async (deviceId?: string | null): Promise<MediaStream> => {
	return navigator.mediaDevices.getUserMedia({
		audio: deviceId ? {
			deviceId: {exact: deviceId},
		} : true,
	});
};

export const enumerateAudioInputDevices = async (): Promise<MediaDeviceInfo[]> => {
	const allDevices = await navigator.mediaDevices.enumerateDevices();
	return allDevices.filter((device) => device.kind === "audioinput");
};

export const refreshAudioDevices = async (preferredDeviceId?: string | null): Promise<Devices> => {
	const audioInputDevices = await enumerateAudioInputDevices();
	return buildDevicesState(audioInputDevices, preferredDeviceId);
};

export const requestRecordingMicrophoneAccess = async (deviceId?: string | null): Promise<MediaStream> => {
	return requestMicrophoneAccess(deviceId);
};

export const buildDevicesState = (devices: MediaDeviceInfo[], preferredDeviceId?: string | null): Devices => {
	const selectedDevice = preferredDeviceId
		? (devices.find((device) => device.deviceId === preferredDeviceId) || devices[0] || null)
		: (devices[0] || null);

	return {
		devices, selectedDevice,
	};
};

export const stopMediaStream = (stream?: MediaStream | null): void => {
	stream?.getTracks().forEach((track) => track.stop());
};

export const getMicrophoneInitErrorMessage = (error: unknown): string => {
	const {name, message} = normalizeMicrophoneError(error);
	const lowered = `${name} ${message}`.toLowerCase();

	if (
		name === "NotAllowedError"
		|| name === "PermissionDeniedError"
		|| lowered.includes("notallowederror")
		|| lowered.includes("permission denied")
		|| lowered.includes("permission denied by system")
		|| lowered.includes("permission check has failed")
		|| lowered.includes("service-not-allowed")
		|| lowered.includes("not-allowed")
	) {
		return "Microphone access denied. Please enable it in system settings and try again.";
	}

	if (
		name === "NotFoundError"
		|| name === "DevicesNotFoundError"
		|| lowered.includes("devicesnotfounderror")
		|| lowered.includes("requested device not found")
		|| lowered.includes("no audio input")
		|| lowered.includes("no microphone")
	) {
		return "No microphone detected. Connect an input device and try again.";
	}

	if (
		name === "NotReadableError"
		|| name === "TrackStartError"
		|| lowered.includes("notreadableerror")
		|| lowered.includes("trackstarterror")
		|| lowered.includes("could not start audio source")
		|| lowered.includes("device in use")
		|| lowered.includes("microphone is in use")
	) {
		return "Microphone is in use by another app. Close other apps using audio input and try again.";
	}

	return "Failed to initialize microphone access. Please restart SpeechDesk and try again.";
};

const normalizeMicrophoneError = (error: unknown): {name: string; message: string} => {
	if (error instanceof DOMException || error instanceof Error) {
		return {
			name: error.name || "",
			message: error.message || "",
		};
	}

	if (error && typeof error === "object") {
		const candidate = error as {name?: unknown; message?: unknown; error?: unknown};
		return {
			name: typeof candidate.name === "string" ? candidate.name : "",
			message: typeof candidate.message === "string"
				? candidate.message
				: (typeof candidate.error === "string" ? candidate.error : ""),
		};
	}

	if (typeof error === "string") {
		return {
			name: "",
			message: error,
		};
	}

	return {
		name: "",
		message: "",
	};
};
