import {useEffect, useState} from "react";
import {useTranscription} from "../../context/TranscriptionContext";
import {SettingsChoiceGroup, SettingsNote, SettingsPanel, SettingsRow, SettingsTextButton} from "./SettingsShared";


type ShortcutTarget = "record" | "writeMode" | "pauseResume";

export function HotkeySettingsTab() {
	const {hotkey, setHotkey, writeModeHotkey, setWriteModeHotkey, pauseResumeHotkey, setPauseResumeHotkey, hotkeyRegistrationErrors, hotkeyMode, setHotkeyMode} = useTranscription();
	const [capturingShortcut, setCapturingShortcut] = useState<ShortcutTarget | null>(null);
	const [hotkeyError, setHotkeyError] = useState<string | null>(null);
	const shortcutAssignments = [{
		id: "record" as const,
		label: "Recording hotkey",
		description: "Start or stop dictation from anywhere without returning to SpeechDesk.",
		value: hotkey,
		registrationError: hotkeyRegistrationErrors.record,
	}, {
		id: "writeMode" as const,
		label: "Write Mode hotkey",
		description: "Toggle direct typing into the currently focused app while SpeechDesk keeps listening.",
		value: writeModeHotkey,
		registrationError: hotkeyRegistrationErrors.writeMode,
	}, {
		id: "pauseResume" as const,
		label: "Pause / Resume hotkey",
		description: "Pause an active session, then continue without clearing the current transcript.",
		value: pauseResumeHotkey,
		registrationError: hotkeyRegistrationErrors.pauseResume,
	},];
	const recordingModeDescription = hotkeyMode === "hold"
		? "Hold the recording shortcut while speaking. Releasing the keys stops the session."
		: "Press the recording shortcut once to start and again to stop the current session.";

	useEffect(() => {
		if (!capturingShortcut) {
			return;
		}

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setCapturingShortcut(null);
				setHotkeyError(null);
				return;
			}

			event.preventDefault();
			event.stopPropagation();

			if (["Control", "Shift", "Alt", "Command", "Meta"].includes(event.key)) {
				return;
			}

			const modifiers = [];
			if (event.ctrlKey) modifiers.push("Control");
			if (event.shiftKey) modifiers.push("Shift");
			if (event.altKey) modifiers.push("Alt");
			if (event.metaKey) modifiers.push("Command");

			const key = event.key === " " ? "Space" : event.key.length === 1 ? event.key.toUpperCase() : event.key;
			const nextHotkey = [...modifiers, key].join("+");
			const conflictLabel = getConflictingHotkeyLabel(capturingShortcut, nextHotkey, {
				record: hotkey, writeMode: writeModeHotkey, pauseResume: pauseResumeHotkey,
			});

			if (conflictLabel) {
				setHotkeyError(`${conflictLabel} already uses ${nextHotkey}. Choose a different shortcut.`);
				return;
			}

			if (capturingShortcut === "record") {
				setHotkey(nextHotkey);
			}
			else if (capturingShortcut === "writeMode") {
				setWriteModeHotkey(nextHotkey);
			}
			else {
				setPauseResumeHotkey(nextHotkey);
			}

			setCapturingShortcut(null);
			setHotkeyError(null);
		};

		window.addEventListener("keydown", handleKeyDown, true);
		return () => window.removeEventListener("keydown", handleKeyDown, true);
	}, [capturingShortcut, hotkey, pauseResumeHotkey, setHotkey, setPauseResumeHotkey, setWriteModeHotkey, writeModeHotkey]);

	return (<div className="space-y-3">
      <SettingsPanel title="Assignments">
        {shortcutAssignments.map((shortcut, index) => (<SettingsRow
		          key={shortcut.id}
		          label={shortcut.label}
		          description={shortcut.description}
		          noBorder={index === shortcutAssignments.length - 1}
		          align="start"
	          >
            <HotkeyAssignmentControl
	            hotkey={shortcut.value}
	            registrationError={shortcut.registrationError}
	            isCapturing={capturingShortcut === shortcut.id}
	            onCapture={() => {
		            setCapturingShortcut(shortcut.id);
		            setHotkeyError(null);
	            }}
	            onCancel={() => {
		            setCapturingShortcut(null);
		            setHotkeyError(null);
	            }}
            />
          </SettingsRow>))}
      </SettingsPanel>

      <SettingsPanel title="Behavior">
        <SettingsRow label="Recording mode" description={recordingModeDescription} noBorder>
          <SettingsChoiceGroup
	          value={hotkeyMode}
	          onChange={(value) => setHotkeyMode(value as "toggle" | "hold")}
	          options={[{value: "toggle", label: "Toggle"}, {value: "hold", label: "Hold to talk"}]}
          />
        </SettingsRow>
      </SettingsPanel>

	    {capturingShortcut && <SettingsNote tone="accent">Press the keys you want to assign. Escape cancels capture without changing the current shortcut.</SettingsNote>}
	    {hotkeyError && <SettingsNote tone="danger">{hotkeyError}</SettingsNote>}
    </div>);
}

function HotkeyAssignmentControl({
	hotkey, registrationError, isCapturing, onCapture, onCancel,
}: {
	hotkey: string;
	registrationError?: string | null;
	isCapturing: boolean;
	onCapture: () => void;
	onCancel: () => void;
}) {
	return (<div className="w-full min-w-56 sm:ml-auto sm:w-auto">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <HotkeyPreview value={hotkey} isCapturing={isCapturing}/>
        <SettingsTextButton onClick={isCapturing ? onCancel : onCapture} tone={isCapturing ? "accent" : "default"}>
          {isCapturing ? "Cancel" : "Record"}
        </SettingsTextButton>
      </div>
      {registrationError && <p className="mt-2 text-xs leading-5 text-red-600 dark:text-red-300 sm:text-right">{registrationError}</p>}
    </div>);
}

function HotkeyPreview({
	value, isCapturing,
}: {
	value: string;
	isCapturing: boolean;
}) {
	if (isCapturing) {
		return <div className="flex items-center justify-center rounded-lg border border-dashed border-[#7c5cfc]/35 bg-[#7c5cfc]/8 px-2 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#5f42de]">
        Press keys...
      </div>;
	}

	return <HotkeyTokenList value={value}/>
}

function HotkeyTokenList({
	value,
}: {
	value: string;
}) {
	const tokens = value.split("+").filter(Boolean);
	const keycapClassName = "text-[12px] font-medium text-[#1a1a2e] dark:text-[#f2f2ff]";

	return (<div className="flex flex-wrap items-center gap-1" style={{fontFamily: "'JetBrains Mono', monospace"}}>
      {tokens.map((token, index) => (<div key={`${value}-${token}-${index}`} className="flex items-center gap-1">
          {index > 0 && <span className="text-[11px] text-[#cccba8]">+</span>}
          <span className={keycapClassName}>{token}</span>
        </div>))}
    </div>);
}

const getConflictingHotkeyLabel = (
	target: ShortcutTarget,
	hotkey: string,
	assignedHotkeys: Record<ShortcutTarget, string>,
) => {
	if (target !== "record" && assignedHotkeys.record === hotkey) {
		return "Recording hotkey";
	}

	if (target !== "writeMode" && assignedHotkeys.writeMode === hotkey) {
		return "Write Mode hotkey";
	}

	if (target !== "pauseResume" && assignedHotkeys.pauseResume === hotkey) {
		return "Pause / Resume hotkey";
	}

	return null;
};
