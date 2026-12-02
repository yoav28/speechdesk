import {cx} from "../internal/cx";
import styles from "./TranscriptOutput.module.css";


export type TranscriptTokenLike = {
	type: "word" | "punctuation" | string;
	content: string;
	confidence?: number;
};

export type TranscriptOutputProps = {
	currentText: TranscriptTokenLike[];
	previewText: string;
	confidenceHighlight: boolean;
	className?: string;
	textClassName?: string;
	footerClassName?: string;
	wordCountLabel?: string;
	minimumWordOpacity?: number;
};


export function TranscriptOutput({
	currentText,
	previewText,
	confidenceHighlight,
	className,
	textClassName,
	footerClassName,
	wordCountLabel = "Word Count",
	minimumWordOpacity = 0.35,
}: TranscriptOutputProps) {
	const previewPrefix = getPreviewPrefix(currentText, previewText);

	return <div className={cx(styles.root, className)}>
		<div className={cx(styles.text, textClassName)}>
			<span>
				{currentText.map((item, index) => {
					const confidence = item.confidence ?? 1;
					const opacity = confidenceHighlight && item.type === "word" ? Math.max(minimumWordOpacity, Math.min(1, confidence)) : 1;
					const prefix = item.type === "word" ? " " : "";

					return <span key={`${item.content}-${index}`} style={{opacity}}>{prefix}{item.content}</span>;
				})}
			</span>
			<span className={styles.preview}>{previewPrefix}{previewText}</span>
		</div>
		<div className={cx(styles.footer, footerClassName)}>
			<span>{wordCountLabel}: {currentText.length}</span>
		</div>
	</div>;
}


function getPreviewPrefix(currentText: TranscriptTokenLike[], previewText: string): string {
	if (!previewText.trim()) {
		return "";
	}

	const trimmedPreview = previewText.trimStart();
	const startsWithWord = /^[\p{L}\p{N}]/u.test(trimmedPreview);
	if (!startsWithWord) {
		return "";
	}

	const last = currentText[currentText.length - 1];
	if (!last) {
		return "";
	}

	if (last.type === "word") {
		return " ";
	}

	if ([".", "!", "?", ",", ";", ":"].includes(last.content)) {
		return " ";
	}

	return "";
}
