import Microphone from "../Microphone";


type CompactViewProps = {
	isReady: boolean; isRecording: boolean; titleText: string; hasError: boolean; timeText: string; outputText: string; onStart: () => Promise<void>;
	onStop: () => Promise<void>; onToggleCompactMode: () => void;
};

export default function CompactView({
	isReady, isRecording, titleText, hasError, timeText, outputText, onStart, onStop, onToggleCompactMode,
}: CompactViewProps) {
	return (<main className="compact-mode" data-tauri-drag-region>
      <div className="compact-controls">
        <Microphone disabled={!isReady} isRecording={isRecording} startSession={() => void onStart()} onStopRecording={() => void onStop()} variant="compact"/>
        <div className="compact-info">
          <span className={`compact-status ${hasError ? "error" : ""}`}>{titleText}</span>
          <span className="compact-timer">{timeText}</span>
        </div>
        <button className="compact-expand" onClick={onToggleCompactMode} aria-label="Expand">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 3 21 3 21 9"/>
            <polyline points="9 21 3 21 3 15"/>
            <line x1="21" y1="3" x2="14" y2="10"/>
            <line x1="3" y1="21" x2="10" y2="14"/>
          </svg>
        </button>
      </div>
      <div className="compact-output">{outputText}</div>
    </main>);
}
