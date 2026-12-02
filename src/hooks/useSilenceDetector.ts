import {useCallback, useEffect, useRef} from "react";
import {SilenceSensitivity} from "../types";


type UseSilenceDetectorOptions = {
	enabled: boolean; thresholdSeconds: number; sensitivity: SilenceSensitivity; onSilence: () => void; sampleRate?: number;
};

const SILENCE_RMS_THRESHOLDS: Record<SilenceSensitivity, number> = {
	low: 0.006, medium: 0.010, high: 0.015,
};

export const useSilenceDetector = ({
	enabled, thresholdSeconds, sensitivity, onSilence, sampleRate = 16000,
}: UseSilenceDetectorOptions) => {
	const silentMsRef = useRef(0);
	const triggeredRef = useRef(false);
	const silenceRmsThreshold = SILENCE_RMS_THRESHOLDS[sensitivity];

	useEffect(() => {
		silentMsRef.current = 0;
		triggeredRef.current = false;
	}, [enabled, silenceRmsThreshold, thresholdSeconds]);

	const reset = useCallback(() => {
		silentMsRef.current = 0;
		triggeredRef.current = false;
	}, []);

	const processChunk = useCallback((chunk: Float32Array) => {
		if (!enabled || chunk.length === 0) {
			return;
		}

		const rms = calculateRms(chunk);
		if (rms >= silenceRmsThreshold) {
			silentMsRef.current = 0;
			triggeredRef.current = false;
			return;
		}

		const durationMs = (chunk.length / sampleRate) * 1000;
		silentMsRef.current += durationMs;

		if (triggeredRef.current || silentMsRef.current < thresholdSeconds * 1000) {
			return;
		}

		triggeredRef.current = true;
		onSilence();
	}, [enabled, onSilence, sampleRate, silenceRmsThreshold, thresholdSeconds]);

	return {
		processChunk, reset,
	};
};

const calculateRms = (chunk: Float32Array): number => {
	let sum = 0;

	for (let i = 0; i < chunk.length; i += 1) {
		const sample = chunk[i] || 0;
		sum += sample * sample;
	}

	return Math.sqrt(sum / chunk.length);
};
