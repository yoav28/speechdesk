import {Devices, TextType} from "../../types";
import {SttProviderId} from "../../stt/types";
import type {ReactNode} from "react";
import ToggleSwitch from "./ToggleSwitch";
import TranscriptionOutput from "./TranscriptionOutput";
import {BoltIcon, ChevronDownIcon, CopyIcon, DownloadIcon, GlobeIcon, HistoryIcon, MicIcon, MinimizeIcon, MoonIcon, SettingsIcon, SquareStopIcon, SunIcon, TrashIcon, VolumeIcon,} from "./icons";


type LanguageOption = {
	code: string; native: string;
};

type ProviderOption = {
	id: SttProviderId; label: string;
};

type AppShellProps = {
	statusLabel: string; statusError: boolean; theme: "light" | "dark"; isRecording: boolean; isReady: boolean; devices: Devices; provider: SttProviderId;
	providerOptions: ProviderOption[]; language: string; languageOptions: LanguageOption[]; inkMode: boolean; confidenceHighlight: boolean;
	currentText: TextType; previewText: string; hotkey: string; notices: string[]; canExport: boolean; onSelectDevice: (deviceId: string) => void;
	onProviderChange: (provider: SttProviderId) => void; onLanguageChange: (language: string) => void; onInkModeChange: (enabled: boolean) => void;
	onConfidenceHighlightChange: (enabled: boolean) => void; onToggleRecording: () => void; onOpenSettings: () => void; onOpenHistory: () => void;
	onToggleCompactMode: () => void; onToggleTheme: () => void; onCopy: () => void; onClear: () => void; onOpenExport: () => void;
};

const DEVICES_PLACEHOLDER = "__device_placeholder__";

export default function AppShell({
	statusLabel, statusError, theme, isRecording, isReady, devices, provider, providerOptions, language, languageOptions, inkMode, confidenceHighlight,
	currentText, previewText, hotkey, notices, canExport, onSelectDevice, onProviderChange, onLanguageChange, onInkModeChange, onConfidenceHighlightChange,
	onToggleRecording, onOpenSettings, onOpenHistory, onToggleCompactMode, onToggleTheme, onCopy, onClear, onOpenExport,
}: AppShellProps) {
	const selectedDeviceValue = devices.selectedDevice?.deviceId || DEVICES_PLACEHOLDER;

	return (<div className="workspace-shell">
      <aside className="workspace-sidebar">
        <div className="workspace-logo" aria-hidden>
          S
        </div>

        <div className="workspace-sidebar-divider"/>

        <div className="workspace-sidebar-group">
          <button
	          type="button"
	          className={`workspace-icon-button ${isRecording ? "is-active" : ""}`}
	          onClick={onToggleRecording}
	          aria-label={isRecording ? "Stop recording" : "Start recording"}
	          disabled={!isReady && !isRecording}
          >
            {isRecording ? <SquareStopIcon className="workspace-icon"/> : <MicIcon className="workspace-icon"/>}
          </button>
          <button type="button" className="workspace-icon-button" onClick={onOpenHistory} aria-label="History">
            <HistoryIcon className="workspace-icon"/>
          </button>
          <button type="button" className="workspace-icon-button" onClick={onOpenSettings} aria-label="Settings">
            <SettingsIcon className="workspace-icon"/>
          </button>
        </div>

        <div className="workspace-sidebar-divider workspace-sidebar-divider-end"/>

        <button
	        type="button"
	        className="workspace-icon-button workspace-sidebar-bottom"
	        onClick={onToggleCompactMode}
	        aria-label="Compact mode"
        >
          <MinimizeIcon className="workspace-icon"/>
        </button>
      </aside>

      <section className="workspace-main">
        <header className="workspace-header">
          <div>
            <h1>SpeechDesk</h1>
            <p>Real-time speech transcription</p>
          </div>
          <div className="workspace-header-right">
            <span className={`workspace-status-badge ${statusError ? "is-error" : ""}`}>{statusLabel}</span>
            <button
	            type="button"
	            className="workspace-icon-button workspace-theme-button"
	            onClick={onToggleTheme}
	            aria-label="Toggle theme"
            >
              {theme === "dark" ? <SunIcon className="workspace-icon"/> : <MoonIcon className="workspace-icon"/>}
            </button>
          </div>
        </header>

        <div className="workspace-controls">
          <ControlSelect
	          icon={<VolumeIcon className="workspace-control-icon"/>}
	          value={selectedDeviceValue}
	          onChange={onSelectDevice}
	          widthClassName="is-wide"
	          options={devices.devices.length > 0 ? devices.devices.map((device) => ({
		          value: device.deviceId, label: device.label || `Device ${device.deviceId.slice(0, 10)}`,
	          })) : [{value: DEVICES_PLACEHOLDER, label: "No microphone found"}]}
	          disabled={devices.devices.length === 0}
          />

          <div className="workspace-control-divider"/>

          <ControlSelect
	          icon={<BoltIcon className="workspace-control-icon"/>}
	          value={provider}
	          onChange={(value) => onProviderChange(value as SttProviderId)}
	          widthClassName="is-wide"
	          options={providerOptions.map((option) => ({value: option.id, label: option.label}))}
          />

          <div className="workspace-control-divider"/>

          <ControlSelect
	          icon={<GlobeIcon className="workspace-control-icon"/>}
	          value={language}
	          onChange={onLanguageChange}
	          widthClassName="is-compact"
	          options={languageOptions.map((option) => ({value: option.code, label: option.native}))}
          />

          <div className="workspace-write-mode">
            <ToggleSwitch checked={inkMode} onChange={onInkModeChange} ariaLabel="Write mode"/>
            <span>
              ⌨ <span>Write Mode</span>
            </span>
          </div>
        </div>

        <section className="workspace-card">
          <div className="workspace-card-content">
            <TranscriptionOutput
	            currentText={currentText}
	            previewText={previewText}
	            confidenceHighlight={confidenceHighlight}
	            hotkey={hotkey}
	            notices={notices}
            />
          </div>

          <div className="workspace-card-divider"/>

          <footer className="workspace-card-footer">
            <div className="workspace-footer-left">
              <div className="workspace-footer-actions">
                <button type="button" className="workspace-small-button" onClick={onCopy} aria-label="Copy">
                  <CopyIcon className="workspace-small-icon"/>
                </button>
                <button type="button" className="workspace-small-button" onClick={onClear} aria-label="Clear">
                  <TrashIcon className="workspace-small-icon"/>
                </button>
                <button
	                type="button"
	                className="workspace-small-button"
	                onClick={onOpenExport}
	                aria-label="Export"
	                disabled={!canExport}
                >
                  <DownloadIcon className="workspace-small-icon"/>
                </button>
              </div>

              <div className="workspace-highlight-toggle">
                <ToggleSwitch
	                checked={confidenceHighlight}
	                onChange={onConfidenceHighlightChange}
	                ariaLabel="Confidence highlight"
                />
                <span>Confidence Highlight</span>
              </div>
            </div>

            <button
	            type="button"
	            className="workspace-record-button"
	            onClick={onToggleRecording}
	            disabled={!isReady && !isRecording}
            >
              {isRecording ? <SquareStopIcon className="workspace-record-icon"/> : <MicIcon className="workspace-record-icon"/>}
	            <span>{isRecording ? "Stop Recording" : "Start Recording"}</span>
            </button>
          </footer>
        </section>
      </section>
    </div>);
}

type ControlSelectProps = {
	icon: ReactNode; value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; widthClassName: "is-wide" | "is-compact";
	disabled?: boolean;
};


function ControlSelect({icon, value, onChange, options, widthClassName, disabled}: ControlSelectProps) {
	return (<label className={`workspace-control-select ${widthClassName}`}>
      {icon}
			<select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        {options.map((option) => (<option key={option.value} value={option.value}>
            {option.label}
          </option>))}
      </select>
      <ChevronDownIcon className="workspace-chevron"/>
    </label>);
}
