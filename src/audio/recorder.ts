/* @refresh reset */
import {useCallback, useEffect, useRef, useState} from "react";
import {requestMicrophoneAccess, stopMediaStream} from "./microphone";


type StartOptions = {
	deviceId: string; sampleRate: number; onAudioChunk: (chunk: Float32Array) => void; stream?: MediaStream | null;
};

export const useAudioRecorder = () => {
	const [isRecording, setIsRecording] = useState(false);
	const streamRef = useRef<MediaStream | null>(null);
	const contextRef = useRef<AudioContext | null>(null);
	const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
	const processorRef = useRef<ScriptProcessorNode | null>(null);

	const stopRecording = useCallback(() => {
		processorRef.current?.disconnect();
		sourceRef.current?.disconnect();

		streamRef.current?.getTracks().forEach((track) => track.stop());

		if (contextRef.current) {
			contextRef.current.close().catch(() => { });
		}

		processorRef.current = null;
		sourceRef.current = null;
		streamRef.current = null;
		contextRef.current = null;
		setIsRecording(false);
	}, []);

	const startRecording = useCallback(async ({deviceId, sampleRate, onAudioChunk, stream: existingStream}: StartOptions) => {
		if (isRecording) {
			return;
		}

		let stream: MediaStream | null = null;
		let context: AudioContext | null = null;

		try {
			stream = existingStream || await requestMicrophoneAccess(deviceId);

			context = new AudioContext();
			const source = context.createMediaStreamSource(stream);
			const processor = context.createScriptProcessor(4096, 1, 1);

			processor.onaudioprocess = (event) => {
				const input = event.inputBuffer.getChannelData(0);
				const chunk = resample(input, context!.sampleRate, sampleRate);
				onAudioChunk(chunk);
			};

			source.connect(processor);
			processor.connect(context.destination);

			streamRef.current = stream;
			contextRef.current = context;
			sourceRef.current = source;
			processorRef.current = processor;
			setIsRecording(true);
		}
		catch (error) {
			stopMediaStream(stream);
			if (context) {
				await context.close().catch(() => { });
			}
			throw error;
		}
	}, [isRecording]);

	useEffect(() => {
		return () => {
			stopRecording();
		};
	}, [stopRecording]);

	return {
		isRecording, startRecording, stopRecording, audioContext: contextRef.current, sourceNode: sourceRef.current,
	};
};

const resample = (input: Float32Array, fromRate: number, toRate: number): Float32Array => {
	if (fromRate === toRate) {
		return new Float32Array(input);
	}

	const ratio = fromRate / toRate;
	const length = Math.max(1, Math.round(input.length / ratio));
	const output = new Float32Array(length);

	for (let i = 0; i < length; i += 1) {
		const index = Math.round(i * ratio);
		output[i] = input[Math.min(index, input.length - 1)] || 0;
	}

	return output;
};
