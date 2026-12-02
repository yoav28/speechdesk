import {MicrophoneButton, type MicrophoneButtonVariant} from "../shared-ui/components/MicrophoneButton";


interface Props {
	disabled: boolean;
	isRecording: boolean;
	startSession: () => void;
	onStopRecording: () => void | Promise<void>;
	variant?: MicrophoneButtonVariant;
}


export default function Microphone({disabled, isRecording, startSession, onStopRecording, variant = "default"}: Props) {
	return <MicrophoneButton
		disabled={disabled}
		isRecording={isRecording}
		onStart={startSession}
		onStop={onStopRecording}
		variant={variant}
		startIcon={<img src="/assets/mic.svg" alt="" aria-hidden="true"/>}
		stopIcon={<img src="/assets/stop.svg" alt="" aria-hidden="true"/>}
	/>;
}
