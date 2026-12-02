import type {CSSProperties} from "react";
import {Maximize2, Mic, Pause, Play, Square} from "lucide-react";


type CompactHomeViewProps = {
	recordingState: "idle" | "connecting" | "recording" | "paused" | "reconnecting" | "error";
	displayStatusLabel: string;
	statusColorClass: string;
	canStartRecording: boolean;
	hasTranscript: boolean;
	currentTranscript: string;
	errorMessage: string | null;
	fallbackReasonText: string | null;
	writeMode: boolean;
	targetApp: string | null;
	onSetNormalView: () => void;
	onStartRecording: () => Promise<void>;
	onStopRecording: () => Promise<void>;
	onPauseRecording: () => Promise<void>;
	onResumeRecording: () => Promise<void>;
};

const TWO_LINE_CLAMP_STYLE: CSSProperties = {
	display: "-webkit-box", overflow: "hidden", WebkitBoxOrient: "vertical", WebkitLineClamp: 2,
};

export function CompactHomeView({
	recordingState, displayStatusLabel, statusColorClass, canStartRecording, hasTranscript, currentTranscript, errorMessage,
	fallbackReasonText, writeMode, targetApp, onSetNormalView, onStartRecording, onStopRecording, onPauseRecording, onResumeRecording,
}: CompactHomeViewProps) {
	const compactStatusLabel = getCompactStatusLabel({displayStatusLabel, recordingState});
	const metaLabel = getMetaLabel({
		fallbackReasonText, recordingState, targetApp, writeMode,
	});
	const message = getMessage({
		currentTranscript, errorMessage, fallbackReasonText, hasTranscript, recordingState, targetApp, writeMode,
	});
	const statusLabelClassName = recordingState === "error"
			? "text-red-700 dark:text-red-300"
			: "text-zinc-500 dark:text-app-text-muted";
	const messageClassName = recordingState === "error"
		? "text-red-700 dark:text-red-200"
		: "text-zinc-700 dark:text-app-text-secondary";

	return (<div className="flex size-full flex-col overflow-hidden bg-zinc-50 dark:bg-app-shell">
      <div className="flex items-center gap-3 border-b border-zinc-200/80 px-3 py-2 dark:border-app-border-strong">
        <div className="min-w-0 flex-1" data-tauri-drag-region>
          <div className="flex min-w-0 items-center gap-2">
            <span className={`size-2 rounded-full ${statusColorClass} ${recordingState === "recording" ? "animate-pulse" : ""}`}/>
            <span className={`truncate text-[11px] font-semibold uppercase tracking-[0.18em] ${statusLabelClassName}`}>{compactStatusLabel}</span>
          </div>
        </div>

        <button
	        type="button"
	        onClick={onSetNormalView}
	        className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-muted dark:hover:bg-app-panel-muted dark:hover:text-app-text-secondary"
	        aria-label="Expand"
        >
          <Maximize2 className="size-4"/>
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center gap-3 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          {metaLabel && <p className="mb-1 truncate text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400 dark:text-app-text-dim">{metaLabel}</p>}
          <p dir="auto" className={`text-sm leading-5 ${messageClassName}`} style={TWO_LINE_CLAMP_STYLE}>
            {message}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 border-l border-zinc-200/80 pl-3 dark:border-app-border-strong">
          {(recordingState === "idle" || recordingState === "error") && <button
	          type="button"
	          onClick={() => void onStartRecording()}
	          disabled={!canStartRecording}
	          className="flex h-10 min-w-[88px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Mic className="size-4"/>
            <span>Record</span>
          </button>}

          {(recordingState === "connecting" || recordingState === "reconnecting") && <button
	          type="button"
	          onClick={() => void onStopRecording()}
	          className="flex h-10 min-w-[88px] items-center justify-center gap-2 rounded-xl bg-red-600 px-3 text-sm font-medium text-white transition-colors hover:bg-red-700"
          >
            <Square className="size-4"/>
            <span>Cancel</span>
          </button>}

          {recordingState === "recording" && (<>
              <button
	              type="button"
	              onClick={() => void onStopRecording()}
	              className="flex h-10 min-w-[88px] items-center justify-center gap-2 rounded-xl bg-red-600 px-3 text-sm font-medium text-white transition-colors hover:bg-red-700"
              >
                <Square className="size-4"/>
                <span>Stop</span>
              </button>
              <button
	              type="button"
	              onClick={() => void onPauseRecording()}
	              className="flex size-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
	              aria-label="Pause recording"
              >
                <Pause className="size-4"/>
              </button>
            </>)}

          {recordingState === "paused" && (<>
              <button
	              type="button"
	              onClick={() => void onResumeRecording()}
	              className="flex h-10 min-w-[88px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                <Play className="size-4"/>
                <span>Resume</span>
              </button>
              <button
	              type="button"
	              onClick={() => void onStopRecording()}
	              className="flex size-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
	              aria-label="Stop recording"
              >
                <Square className="size-4"/>
              </button>
            </>)}
        </div>
      </div>
    </div>);
}

const getCompactStatusLabel = ({
	displayStatusLabel, recordingState,
}: {
	displayStatusLabel: string;
	recordingState: CompactHomeViewProps["recordingState"];
}) => {
	if (recordingState === "recording") {
		return displayStatusLabel.toLowerCase().startsWith("writing") ? "Writing" : "Recording";
	}

	if (recordingState === "error") {
		return "Needs attention";
	}

	switch (recordingState) {
		case "connecting":
			return "Connecting";
		case "reconnecting":
			return "Reconnecting";
		case "paused":
			return "Paused";
		default:
			return "Ready";
	}
};

const getMetaLabel = ({
	fallbackReasonText, recordingState, targetApp, writeMode,
}: {
	fallbackReasonText: string | null;
	recordingState: CompactHomeViewProps["recordingState"];
	targetApp: string | null;
	writeMode: boolean;
}) => {
	if (recordingState !== "error" && fallbackReasonText) {
		return "Local fallback active";
	}

	if (writeMode && targetApp) {
		return `Writing to ${targetApp}`;
	}

	if (writeMode) {
		return "Write mode";
	}

	return null;
};

const getMessage = ({
	currentTranscript, errorMessage, fallbackReasonText, hasTranscript, recordingState, targetApp, writeMode,
}: {
	currentTranscript: string;
	errorMessage: string | null;
	fallbackReasonText: string | null;
	hasTranscript: boolean;
	recordingState: CompactHomeViewProps["recordingState"];
	targetApp: string | null;
	writeMode: boolean;
}) => {
	if (errorMessage) {
		return errorMessage;
	}

	if (hasTranscript) {
		return currentTranscript;
	}

	if (fallbackReasonText) {
		return "Cloud unavailable. Using Local for this session.";
	}

	if (recordingState === "connecting") {
		return "Connecting to the transcription service.";
	}

	if (recordingState === "reconnecting") {
		return "Reconnecting to the transcription service.";
	}

	if (recordingState === "paused") {
		return "Recording paused. Resume when you're ready.";
	}

	if (writeMode) {
		return targetApp ? `Ready to write directly into ${targetApp}.` : "Ready to write into the active app.";
	}

	return "Ready to capture a quick transcript.";
};
