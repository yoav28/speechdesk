import {TextType} from "../../types";
import {MicIcon} from "./icons";


type TranscriptionOutputProps = {
	currentText: TextType; previewText: string; confidenceHighlight: boolean; hotkey: string; notices: string[];
};

const getPreviewPrefix = (currentText: TextType, previewText: string): string => {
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
};

export default function TranscriptionOutput({
	currentText, previewText, confidenceHighlight, hotkey, notices,
}: TranscriptionOutputProps) {
	const hasText = currentText.length > 0 || previewText.trim().length > 0;

	if (!hasText) {
		return (<div className="workspace-empty-state">
        <MicIcon className="workspace-empty-icon"/>
        <p className="workspace-empty-title">Press the microphone button to start transcribing</p>
        <p className="workspace-empty-subtitle">Or use {hotkey} hotkey</p>
				{notices.map((notice) => (<p className="workspace-empty-notice" key={notice}>
            {notice}
          </p>))}
      </div>);
	}

	const previewPrefix = getPreviewPrefix(currentText, previewText);

	return (<div className="workspace-output-content">
      <p className="workspace-output-text">
        {currentText.map((item, index) => {
	        const confidence = item.confidence ?? 1;
	        const opacity = confidenceHighlight && item.type === "word" ? Math.max(0.35, Math.min(1, confidence)) : 1;
	        const prefix = item.type === "word" ? " " : "";

	        return (<span key={`${item.content}-${index}`} style={{opacity}}>
              {prefix}
			        {item.content}
            </span>);
        })}
	      <span className="workspace-output-preview">
          {previewPrefix}
		      {previewText}
        </span>
      </p>
			{notices.length > 0 ? (<div className="workspace-notice-list">
          {notices.map((notice) => (<p className="workspace-empty-notice" key={notice}>
              {notice}
            </p>))}
        </div>) : null}
    </div>);
}
