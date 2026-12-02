import type {ReactNode} from "react";
import {cx} from "../internal/cx";
import styles from "./MicrophoneButton.module.css";


export type MicrophoneButtonVariant = "default" | "compact";

export type MicrophoneButtonProps = {
	disabled: boolean;
	isRecording: boolean;
	onStart: () => void;
	onStop: () => void | Promise<void>;
	startIcon?: ReactNode;
	stopIcon?: ReactNode;
	startLabel?: string;
	stopLabel?: string;
	variant?: MicrophoneButtonVariant;
	className?: string;
	id?: string;
	title?: string;
	type?: "button" | "submit" | "reset";
};


export function MicrophoneButton({
	disabled,
	isRecording,
	onStart,
	onStop,
	startIcon,
	stopIcon,
	startLabel = "Start recording",
	stopLabel = "Stop recording",
	variant = "default",
	className,
	id,
	title,
	type = "button",
}: MicrophoneButtonProps) {
	const activeIcon = isRecording ? stopIcon : startIcon;

	return <button
		id={id}
		title={title}
		type={type}
		className={cx(
			styles.root,
			variant === "compact" ? styles.compact : undefined,
			disabled ? styles.disabled : undefined,
			className,
		)}
		disabled={disabled}
		onClick={() => {
			if (isRecording) {
				void onStop();
				return;
			}

			onStart();
		}}
		aria-label={isRecording ? stopLabel : startLabel}
	>
		<span className={cx(styles.icon, isRecording ? styles.stopIcon : undefined)} aria-hidden="true">
			{activeIcon ?? <span className={styles.fallback}>{isRecording ? "■" : "●"}</span>}
		</span>
	</button>;
}
