import {SettingsCombobox, type SettingsComboboxOption} from "../SettingsCombobox";
import {useTranscription} from "../../context/TranscriptionContext";
import {formatSecondsAsClock} from "../../utils/formatSecondsAsClock";
import {SettingsChoiceGroup, SettingsNote, SettingsPanel, SettingsRow} from "./SettingsShared";

const SILENCE_ACTION_OPTIONS: SettingsComboboxOption[] = [{
	value: "pause", label: "Pause recording",
}, {value: "stop", label: "Stop and save"},];

export function SilenceSettingsTab() {
	const {silenceAction, setSilenceAction, silenceSeconds, setSilenceSeconds, silenceSensitivity, setSilenceSensitivity} = useTranscription();
	const formattedThreshold = formatSecondsAsClock(silenceSeconds);

	return (<div className="space-y-3">
      <SettingsPanel title="Silence Automation" description="Decide what happens when SpeechDesk no longer detects speech in the active recording session.">
        <SettingsRow label="Silence action" description="After the configured timeout, either pause the current session or stop and save it.">
          <div className="w-full min-w-56 sm:w-56">
            <SettingsCombobox
	            value={silenceAction}
	            onChange={(value) => setSilenceAction(value as "pause" | "stop")}
	            options={SILENCE_ACTION_OPTIONS}
	            ariaLabel="Silence action"
            />
          </div>
        </SettingsRow>

        <SettingsRow
	        label="Silence threshold"
	        description={`Trigger after ${formattedThreshold} of silence.`}
        >
          <div className="flex min-w-56 items-center gap-3">
            <input
	            type="range"
	            min={5}
	            max={600}
	            step={5}
	            value={silenceSeconds}
	            onChange={(event) => setSilenceSeconds(Number(event.target.value))}
	            className="w-40 accent-[#7c5cfc]"
            />
            <span className="w-14 text-right text-sm text-[#7878a0] dark:text-[#8b8ba8]">{formattedThreshold}</span>
          </div>
        </SettingsRow>

        <SettingsRow label="Sensitivity" description="Higher sensitivity reacts to quieter gaps sooner." noBorder>
          <SettingsChoiceGroup
	          value={silenceSensitivity}
	          onChange={(value) => setSilenceSensitivity(value as "low" | "medium" | "high")}
	          options={[{value: "low", label: "Low"}, {value: "medium", label: "Medium"}, {value: "high", label: "High"}]}
          />
        </SettingsRow>
      </SettingsPanel>

      <SettingsNote>
        Silence automation only acts while audio capture is active. Stop saves history immediately; pause lets you resume without clearing the current transcript.
      </SettingsNote>
    </div>);
}
