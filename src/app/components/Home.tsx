import {type ReactNode, useEffect, useMemo, useRef, useState} from "react";
import {AlertCircle, ChevronDown, Copy, Download, ExternalLink, Keyboard, Loader2, Mic, Pause, Play, Square, Trash2,} from "lucide-react";
import {Link} from "react-router";
import {useTranscription} from "../context/TranscriptionContext";
import {isLowConfidenceToken} from "../utils/transcript";
import {CompactHomeView} from "./CompactHomeView";
import type {TextItem} from "../../types";
import {DropdownSearchField} from "./DropdownSearchField";
import {getSystemSpeechErrorKind} from "../../stt/systemSpeechErrors";


export function Home() {
	const {
		recordingState, statusLabel, isReady, errorMessage, fallbackReasonText, currentText, previewText, currentTranscript, language, languageLabel,
		languageOptions, setLanguage, provider, providerOptions, setProvider, writeMode, setWriteMode, confidenceHighlight, devices, selectedMicrophone,
		setSelectedMicrophone, targetApp, viewMode, setViewMode, startRecording, stopRecording, pauseRecording,
		resumeRecording, clearTranscript, copyTranscript, exportText, setupDiagnostics, runSetupDiagnostics,
	} = useTranscription();

	const [openMenu, setOpenMenu] = useState<MenuId | null>(null);

	useEffect(() => {
		if (!openMenu) {
			return;
		}

		const handlePointerDown = (event: MouseEvent) => {
			if (!(event.target instanceof Element)) {
				return;
			}

			if (!event.target.closest("[data-menu-root]")) {
				setOpenMenu(null);
			}
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setOpenMenu(null);
			}
		};

		document.addEventListener("mousedown", handlePointerDown);
		window.addEventListener("keydown", handleKeyDown);

		return () => {
			document.removeEventListener("mousedown", handlePointerDown);
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [openMenu]);

	const hasTranscript = currentText.length > 0 || previewText.trim().length > 0;
	const canUseManualRecorder = provider !== "system";

	const transcriptContent = useMemo(() => {
		if (!hasTranscript) {
			return null;
		}

		const nodes = [] as React.ReactNode[];

		currentText.forEach((token, index) => {
			const previousToken = currentText[index - 1];

			if (token.type === "word" && shouldInsertSpaceBeforeWord(previousToken)) {
				nodes.push(<span key={`space-${index}`} aria-hidden>
            {" "}
          </span>,);
			}

			const lowConfidence = confidenceHighlight && isLowConfidenceToken(token);
			pushFormattedTokenContent(nodes, token, index, {
				className: lowConfidence ? "rounded bg-yellow-100 px-0.5" : undefined,
				title: lowConfidence ? "Low confidence" : undefined,
			});
		});

		if (previewText.trim()) {
			const needsSpace = shouldInsertSpaceBeforeWord(currentText[currentText.length - 1]);
			nodes.push(<span key="preview-wrap">
          {needsSpace ? " " : ""}
				<span className="text-app-text-muted">{previewText}</span>
        </span>,);
		}

		return nodes;
	}, [confidenceHighlight, currentText, hasTranscript, previewText]);

	const canStartRecording = isReady;
	const showTranscriptOutput = hasTranscript;
	const displayStatusLabel = statusLabel;
	const statusColorClass = getStatusColor(recordingState);
	const writeModeLabel = writeMode && targetApp ? targetApp : "Write Mode";

	if (viewMode === "compact") {
		return (<CompactHomeView
			recordingState={recordingState}
			displayStatusLabel={displayStatusLabel}
			statusColorClass={statusColorClass}
			hasTranscript={hasTranscript}
			currentTranscript={currentTranscript}
			errorMessage={errorMessage}
			fallbackReasonText={fallbackReasonText}
			writeMode={writeMode}
			targetApp={targetApp}
			canStartRecording={canStartRecording}
			onSetNormalView={() => setViewMode("normal")}
			onStartRecording={startRecording}
			onStopRecording={stopRecording}
			onPauseRecording={pauseRecording}
			onResumeRecording={resumeRecording}
		/>);
	}

	return (<div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-zinc-200 bg-white px-6 py-4 dark:border-app-border-strong dark:bg-app-panel-alt">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden">
	            <div className="flex items-center gap-2">
	              <div className={`size-3 rounded-full ${statusColorClass} ${recordingState === "recording" ? "animate-pulse" : ""}`}/>
	              <span className="text-sm font-medium text-zinc-900 dark:text-app-text-primary">{displayStatusLabel}</span>
	            </div>

            <button
	            onClick={() => setWriteMode(!writeMode)}
	            className={`min-w-0 max-w-[18rem] rounded-lg border px-3 py-1.5 text-sm transition-colors ${writeMode ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/12 dark:text-indigo-500" : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-muted dark:hover:bg-app-panel-muted dark:hover:text-app-text-secondary"}`}
	            title={writeMode && targetApp ? targetApp : undefined}
            >
              <div className="flex min-w-0 items-center gap-2">
                <ExternalLink className="size-3.5 shrink-0"/>
                <span className="truncate">{writeModeLabel}</span>
              </div>
            </button>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <DropdownMenu
	            open={openMenu === "language"}
	            setOpen={(open) => setOpenMenu(open ? "language" : null)}
	            label={languageLabel}
	            searchable
	            searchPlaceholder="Search languages"
	            items={languageOptions.map((option) => ({
		            key: option.code,
		            label: option.native,
		            searchText: `${option.native} ${option.label} ${option.code}`,
		            selected: language === option.code,
		            onSelect: () => setLanguage(option.code),
	            }))}
            />

            <DropdownMenu
	            open={openMenu === "provider"}
	            setOpen={(open) => setOpenMenu(open ? "provider" : null)}
	            label={providerOptions.find((option) => option.id === provider)?.label || provider}
	            items={providerOptions.map((option) => ({
		            key: option.id, label: option.label, selected: provider === option.id, onSelect: () => setProvider(option.id),
	            }))}
            />

            <DropdownMenu
	            open={openMenu === "device"}
	            setOpen={(open) => setOpenMenu(open ? "device" : null)}
	            label={selectedMicrophone}
	            icon={<Mic className="size-3.5"/>}
	            disabled={!canUseManualRecorder || devices.devices.length === 0}
	            items={devices.devices.map((device) => ({
		            key: device.deviceId, label: device.label || `Device ${device.deviceId.slice(0, 10)}`,
		            selected: devices.selectedDevice?.deviceId === device.deviceId, onSelect: () => setSelectedMicrophone(device.deviceId),
	            }))}
            />
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-4">
          {fallbackReasonText && (<div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
              <p className="text-sm text-amber-950 dark:text-amber-100">{fallbackReasonText}</p>
            </div>)}

	      {recordingState === "error" && errorMessage && <RecoveryNotice
		      errorMessage={errorMessage}
		      provider={provider}
		      canRetry={canStartRecording}
		      localReady={setupDiagnostics.local.status === "ready"}
		      cloudReady={setupDiagnostics.cloud.status === "ready"}
		      isCheckingSetup={setupDiagnostics.isRunning}
		      onRetry={() => void startRecording()}
		      onSwitchToLocal={() => setProvider("system")}
		      onRunChecks={() => void runSetupDiagnostics()}
	      />}

	      {(recordingState === "connecting" || recordingState === "reconnecting") && (<div className="flex justify-center py-12">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="size-8 animate-spin text-indigo-600"/>
                <p className="text-sm text-zinc-600 dark:text-app-text-muted">
                  {recordingState === "reconnecting" ? "Reconnecting to transcription service..." : "Connecting to transcription service..."}
                </p>
              </div>
            </div>)}

	      {showTranscriptOutput ? (
		      <div className="h-full rounded-lg border border-zinc-200 bg-white p-4 dark:rounded-2xl dark:border-app-border-strong dark:bg-app-panel-alt">
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-zinc-900 dark:text-app-text-primary">{transcriptContent}</div>
            </div>)
		      : recordingState === "idle" ? (<div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-app-panel-muted">
                <Mic className="size-8 text-zinc-400 dark:text-app-text-dim"/>
              </div>
              <h3 className="mb-2 text-lg font-medium text-zinc-900 dark:text-app-text-primary">Ready to Transcribe</h3>
              <p className="max-w-md text-sm text-zinc-600 dark:text-app-text-muted">
                Press the record button or use your global hotkey to start dictating. Your transcript will appear here in real-time.
              </p>
              <div className="mt-6 flex items-center gap-4 text-xs text-zinc-500 dark:text-app-text-muted">
                <div className="flex items-center gap-1.5">
                  <div className="size-2 rounded-full bg-zinc-300 dark:bg-app-text-dim"/>
                  <span>Ready</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="size-2 animate-pulse rounded-full bg-red-500"/>
                  <span>Recording</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="size-2 rounded-full bg-zinc-400 dark:bg-app-text-muted"/>
                  <span>Paused</span>
                </div>
              </div>
            </div>) : null}
      </div>

      <div className="border-t border-zinc-200 bg-white px-6 py-4 dark:border-app-border-strong dark:bg-app-panel-alt">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
	          <div className="flex items-center gap-2">
	            {(recordingState === "idle" || recordingState === "error") && (<button
		            onClick={() => void startRecording()}
		            disabled={!canStartRecording}
		            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                <Mic className="size-4"/>
                <span className="text-sm font-medium">Start Recording</span>
              </button>)}

	          {recordingState === "recording" && (<>
                <button
	                onClick={() => void stopRecording()}
	                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                >
                  <Square className="size-4"/>
                  <span className="text-sm font-medium">Stop</span>
                </button>
                <button
	                onClick={() => void pauseRecording()}
	                className="flex items-center gap-2 rounded-lg bg-zinc-200 px-4 py-2 text-zinc-700 transition-colors hover:bg-zinc-300 dark:bg-app-panel-muted dark:text-app-text-secondary dark:hover:bg-app-input-hover"
                >
                  <Pause className="size-4"/>
                  <span className="text-sm font-medium">Pause</span>
                </button>
              </>)}

		          {recordingState === "paused" && (<>
                <button
	                onClick={() => void stopRecording()}
	                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                >
                  <Square className="size-4"/>
                  <span className="text-sm font-medium">Stop</span>
                </button>
                <button
	                onClick={() => void resumeRecording()}
	                className="flex items-center gap-2 rounded-lg bg-zinc-200 px-4 py-2 text-zinc-700 transition-colors hover:bg-zinc-300 dark:bg-app-panel-muted dark:text-app-text-secondary dark:hover:bg-app-input-hover"
                >
                  <Play className="size-4"/>
	                <span className="text-sm font-medium">Resume</span>
                </button>
              </>)}

	          {(recordingState === "connecting" || recordingState === "reconnecting") && <button
		          onClick={() => void stopRecording()}
		          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
	          >
              <Square className="size-4"/>
              <span className="text-sm font-medium">Cancel</span>
            </button>}
          </div>

          <div className="flex items-center gap-2">
            <button
	            onClick={() => void copyTranscript()}
	            disabled={!hasTranscript}
	            className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
            >
              <Copy className="size-4"/>
              <span>Copy</span>
            </button>

            <div data-menu-root className="relative">
              <button
	              onClick={() => setOpenMenu((current) => current === "export" ? null : "export")}
	              disabled={!hasTranscript}
	              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
              >
                <Download className="size-4"/>
                <span>Export</span>
                <ChevronDown className="size-3.5"/>
              </button>
	            {openMenu === "export" && (
		            <div className="absolute bottom-full right-0 z-10 mb-1 w-40 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:rounded-xl dark:border-app-border-strong dark:bg-app-panel-alt dark:shadow-[0_18px_48px_rgba(0,0,0,0.28)]">
                  <button onClick={() => void onExport("txt", exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-app-text-secondary dark:hover:bg-app-panel-muted">
                    Plain Text
                  </button>
                  <button onClick={() => void onExport("md", exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-app-text-secondary dark:hover:bg-app-panel-muted">
                    Markdown
                  </button>
                  <button onClick={() => void onExport("json", exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-app-text-secondary dark:hover:bg-app-panel-muted">
                    JSON
                  </button>
                  <button onClick={() => void onExport("srt", exportText, setOpenMenu)} className="w-full px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:text-app-text-secondary dark:hover:bg-app-panel-muted">
                    Subtitle (SRT)
                  </button>
                </div>)}
            </div>

            <button
	            onClick={clearTranscript}
	            disabled={!hasTranscript}
	            className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
            >
              <Trash2 className="size-4"/>
              <span>Clear</span>
            </button>

	            <button
		            onClick={() => window.dispatchEvent(new Event("speechdesk:open-shortcuts"))}
		            className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
	            >
	              <Keyboard className="size-4"/>
	              <span>Shortcuts</span>
	            </button>
	          </div>
	        </div>
	      </div>
	    </div>);
}


function RecoveryNotice({
	canRetry, errorMessage, provider, localReady, cloudReady, isCheckingSetup, onRetry, onSwitchToLocal, onRunChecks,
}: {
	canRetry: boolean;
	errorMessage: string;
	provider: string;
	localReady: boolean;
	cloudReady: boolean;
	isCheckingSetup: boolean;
	onRetry: () => void;
	onSwitchToLocal: () => void;
	onRunChecks: () => void;
}) {
	const needsDesktopApp = errorMessage.toLowerCase().includes("tauri desktop app");
	const canSwitchToLocal = provider !== "system" && localReady;
	const canRetryNow = !needsDesktopApp && (canRetry || localReady || cloudReady);
	const systemErrorKind = provider === "system" ? getSystemSpeechErrorKind(errorMessage) : "unknown";
	const title = needsDesktopApp
		? "Cloud dictation needs the desktop app"
		: provider === "system"
			? (systemErrorKind === "no-speech"
				? "No speech heard yet"
				: systemErrorKind === "audio-capture"
					? "Local dictation couldn't hear the microphone"
					: systemErrorKind === "language-not-supported"
						? "Local dictation can't use this language"
						: "Local dictation needs more setup")
			: "SpeechDesk needs a different route to keep going";
	const helperText = needsDesktopApp
		? "You can keep working by switching to Local, or open Provider settings and use the desktop runtime when you need cloud dictation."
		: provider === "system"
			? (systemErrorKind === "no-speech"
				? "Try again and speak right after recording starts. If it keeps happening, check the OS default microphone, then rerun checks."
				: systemErrorKind === "audio-capture"
					? "Check the OS default microphone and privacy permissions, then rerun checks before trying again."
					: systemErrorKind === "language-not-supported"
						? "Pick another language for Local dictation, or switch providers."
						: "Open settings to check permissions and provider setup, or rerun checks before trying again.")
			: canSwitchToLocal
				? "Switch to Local to keep dictating now, or open settings if you want to keep using the cloud provider."
				: cloudReady
					? "The provider looks available, so rerun checks or review settings before trying again."
					: "Open settings to review provider access, then rerun checks before starting another session.";

	return (<div className="mb-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-5 text-red-600"/>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-red-950 dark:text-red-100">{title}</p>
          <p className="mt-1 text-sm text-red-800 dark:text-red-200">{errorMessage}</p>
          <p className="mt-2 text-sm text-red-800/90 dark:text-red-200/90">{helperText}</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
	          {canRetryNow && <button
		          onClick={onRetry}
		          disabled={!canRetry}
		          className="inline-flex items-center gap-2 rounded-lg bg-red-950 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-50 dark:bg-red-50 dark:text-red-950 dark:hover:bg-white"
	          >
              <Play className="size-4"/>
              <span>Try Again</span>
            </button>}

            {canSwitchToLocal && <button
	            onClick={onSwitchToLocal}
	            className="inline-flex items-center gap-2 rounded-lg bg-red-950 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-black dark:bg-red-50 dark:text-red-950 dark:hover:bg-white"
            >
              <Mic className="size-4"/>
              <span>Switch to Local</span>
            </button>}

	          <button
		          onClick={onRunChecks}
		          disabled={isCheckingSetup}
		          className="inline-flex items-center gap-2 rounded-lg border border-red-500/25 bg-white/70 px-3 py-2 text-sm font-medium text-red-900 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-400/20 dark:bg-white/5 dark:text-red-100 dark:hover:bg-white/10"
	          >
              <Loader2 className={`size-4 ${isCheckingSetup ? "animate-spin" : ""}`}/>
              <span>{isCheckingSetup ? "Running checks..." : "Run Checks"}</span>
            </button>

            <Link
	            to="/settings"
	            className="inline-flex items-center gap-2 rounded-lg border border-red-500/25 bg-white/70 px-3 py-2 text-sm font-medium text-red-900 transition-colors hover:bg-white dark:border-red-400/20 dark:bg-white/5 dark:text-red-100 dark:hover:bg-white/10"
            >
              <ExternalLink className="size-4"/>
              <span>Open Settings</span>
            </Link>
          </div>
        </div>
      </div>
    </div>);
}


type DropdownMenuProps = {
	open: boolean; setOpen: (open: boolean) => void; label: string; icon?: ReactNode; disabled?: boolean; items: Array<{
		key: string; label: string; selected: boolean; onSelect: () => void; searchText?: string;
	}>;
	searchable?: boolean;
	searchPlaceholder?: string;
};


function DropdownMenu({open, setOpen, label, icon, disabled, items, searchable = false, searchPlaceholder = "Search"}: DropdownMenuProps) {
	const [searchQuery, setSearchQuery] = useState("");
	const searchInputRef = useRef<HTMLInputElement | null>(null);
	const filteredItems = useMemo(() => {
		const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase();

		if (!searchable || normalizedSearchQuery.length === 0) {
			return items;
		}

		return items.filter((item) => {
			return item.label.toLocaleLowerCase().includes(normalizedSearchQuery)
				|| item.key.toLocaleLowerCase().includes(normalizedSearchQuery)
				|| item.searchText?.toLocaleLowerCase().includes(normalizedSearchQuery);
		});
	}, [items, searchable, searchQuery]);

	useEffect(() => {
		if (!open) {
			setSearchQuery("");
			return;
		}

		if (!searchable) {
			return;
		}

		const frame = window.requestAnimationFrame(() => {
			searchInputRef.current?.focus();
		});

		return () => {
			window.cancelAnimationFrame(frame);
		};
	}, [open, searchable]);

	return (<div data-menu-root className="relative">
      <button
	      onClick={() => setOpen(!open)}
	      disabled={disabled}
	      className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-app-border-strong dark:bg-app-panel dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
      >
        {icon}
	      <span>{label}</span>
        <ChevronDown className="size-3.5"/>
      </button>
		{open && !disabled && (
			<div className="absolute right-0 top-full z-10 mt-1 max-h-64 min-w-48 overflow-auto rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:rounded-xl dark:border-app-border-strong dark:bg-app-panel-alt dark:shadow-[0_18px_48px_rgba(0,0,0,0.28)]">
				{searchable ? (
					<DropdownSearchField
						inputRef={searchInputRef}
						value={searchQuery}
						onChange={setSearchQuery}
						placeholder={searchPlaceholder}
					/>
				) : null}
          {filteredItems.map((item) => (<button
	          key={item.key}
	          onClick={() => {
		          item.onSelect();
		          setOpen(false);
	          }}
	          className={`w-full px-3 py-2 text-left text-sm transition-colors hover:bg-zinc-50 dark:hover:bg-app-panel-muted ${item.selected ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/12 dark:text-indigo-500" : "text-zinc-700 dark:text-app-text-secondary"}`}
          >
              {item.label}
            </button>))}
				{filteredItems.length === 0 ? (
					<div className="px-3 py-2 text-sm text-zinc-500 dark:text-app-text-muted">
						No matching options.
					</div>
				) : null}
        </div>)}
    </div>);
}


type MenuId = "language" | "provider" | "device" | "export";


const getStatusColor = (recordingState: "idle" | "connecting" | "recording" | "paused" | "reconnecting" | "error") => {
	switch (recordingState) {
		case "recording":
			return "bg-red-500";
		case "connecting":
		case "reconnecting":
			return "bg-yellow-500";
		case "paused":
			return "bg-zinc-400";
		case "error":
			return "bg-red-600";
		default:
			return "bg-zinc-300";
	}
};

const shouldInsertSpaceBeforeWord = (previous?: { type: "word" | "punctuation"; content: string }) => {
	if (!previous) {
		return false;
	}

	if (previous.type === "word") {
		return true;
	}

	return [".", "!", "?", ",", ";", ":"].includes(previous.content);
};

const pushFormattedTokenContent = (nodes: ReactNode[], token: TextItem, index: number, options: {
	className?: string;
	title?: string;
}) => {
	const segments = token.content.split("\n");

	segments.forEach((segment, segmentIndex) => {
		if (segmentIndex > 0) {
			nodes.push(<br key={`embedded-break-${index}-${segmentIndex}`}/>);
		}

		if (!segment) {
			return;
		}

		nodes.push(<span
			key={`token-${index}-${segmentIndex}`}
			className={options.className}
			title={options.title}
		>
        {segment}
      </span>,);
	});
};

const onExport = async (format: "txt" | "md" | "json" | "srt", exportText: (format: "txt" | "md" | "json" | "srt", text?: string) => Promise<void>, setOpenMenu: (menu: MenuId | null) => void,) => {
	setOpenMenu(null);
	await exportText(format);
};
