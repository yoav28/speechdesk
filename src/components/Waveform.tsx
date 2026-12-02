import {Waveform as SharedWaveform} from "../shared-ui/components/Waveform";
import type {MutableRefObject} from "react";


type Props = {
	analyserRef: MutableRefObject<AnalyserNode | null>; isRecording: boolean;
};

export default function Waveform({analyserRef, isRecording}: Props) {
	return <SharedWaveform analyserRef={analyserRef} isRecording={isRecording}/>;
}
