import {cx} from "../internal/cx";
import styles from "./LanguagePicker.module.css";


export type LanguagePickerOption = {
	value: string;
	label: string;
};

export type LanguagePickerProps = {
	label: string;
	options: LanguagePickerOption[];
	value: string;
	onChange: (value: string) => void | Promise<void>;
	description?: string;
	id?: string;
	className?: string;
};


export function LanguagePicker({
	label,
	options,
	value,
	onChange,
	description,
	id,
	className,
}: LanguagePickerProps) {
	const resolvedId = id ?? "transcription-ui-language-picker";

	return <div className={cx(styles.root, className)}>
		<label className={styles.label} htmlFor={resolvedId}>{label}</label>
		<div className={styles.selectWrap}>
			<select
				id={resolvedId}
				className={styles.select}
				value={value}
				onChange={(event) => {
					void onChange(event.target.value);
				}}
			>
				{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
			</select>
			<span className={styles.chevron} aria-hidden="true"/>
		</div>
		{description ? <p className={styles.description}>{description}</p> : null}
	</div>;
}
