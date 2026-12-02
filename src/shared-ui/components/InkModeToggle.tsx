import {cx} from "../internal/cx";
import styles from "./InkModeToggle.module.css";


export type InkModeToggleProps = {
	checked: boolean;
	onChange: (checked: boolean) => void;
	label?: string;
	description?: string;
	className?: string;
	id?: string;
};


export function InkModeToggle({
	checked,
	onChange,
	label = "Ink Mode",
	description = "Instantly transcribe via keyboard for a seamless real time speech to text experience.",
	className,
	id,
}: InkModeToggleProps) {
	const resolvedId = id ?? "transcription-ui-ink-mode-toggle";

	return <div className={cx(styles.root, className)}>
		<div className={styles.row}>
			<label className={styles.label} htmlFor={resolvedId}>{label}</label>
			<label className={styles.switch}>
				<input
					id={resolvedId}
					className={styles.input}
					type="checkbox"
					checked={checked}
					onChange={(event) => onChange(event.target.checked)}
				/>
				<span className={styles.track}>
					<span className={styles.thumb}/>
				</span>
			</label>
		</div>
		<p className={styles.description}>{description}</p>
	</div>;
}
