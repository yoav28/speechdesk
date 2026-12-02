import {useEffect, useRef} from "react";


export type UseAudioAnalyserOptions = {
	sourceNode: MediaStreamAudioSourceNode | null;
	audioContext: AudioContext | null;
	isRecording: boolean;
};

/**
 * Attaches a read-only AnalyserNode to the existing audio source.
 * Returns the analyser ref so a canvas component can call
 * getByteFrequencyData() each animation frame.
 */
export function useAudioAnalyser({
	sourceNode,
	audioContext,
	isRecording,
}: UseAudioAnalyserOptions) {
	const analyserRef = useRef<AnalyserNode | null>(null);

	useEffect(() => {
		if (!isRecording || !audioContext || !sourceNode || audioContext.state === "closed") {
			analyserRef.current = null;
			return;
		}

		const analyser = audioContext.createAnalyser();
		analyser.fftSize = 256;
		analyser.smoothingTimeConstant = 0.7;

		// Connect a read-only tap without altering the existing audio graph.
		sourceNode.connect(analyser);
		analyserRef.current = analyser;

		return () => {
			try {
				sourceNode.disconnect(analyser);
			}
			catch {
				// The source may already be disconnected by recorder cleanup.
			}

			analyserRef.current = null;
		};
	}, [audioContext, sourceNode, isRecording]);

	return analyserRef;
}
