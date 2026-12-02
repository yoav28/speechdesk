import {CircleAlert, CircleCheckBig, Cloud, Loader2, Mic, Shield} from "lucide-react";
import {SettingsCombobox, type SettingsComboboxOption} from "../SettingsCombobox";
import {useTranscription} from "../../context/TranscriptionContext";
import {SettingsChoiceGroup, SettingsPanel, SettingsRow, SettingsSwitch, SettingsTextButton} from "./SettingsShared";
import {getProviderDisplayName} from "../../../stt/providerDisplay";


export function GeneralSettingsTab() {
	const {
		devices,
		setSelectedMicrophone,
		selectedMicrophone,
		language,
		languageOptions,
		setLanguage,
		provider,
		preferredProvider,
		providerOptions,
		setProvider,
		setupDiagnostics,
		runSetupDiagnostics,
		theme,
		setTheme,
		zoom,
		zoomLevels,
		setZoom,
		viewMode,
		setViewMode,
		writeMode,
		setWriteMode,
		confidenceHighlight,
		setConfidenceHighlight,
	} = useTranscription();

	const microphoneOptions: SettingsComboboxOption[] = devices.devices.length === 0 ? [{value: "", label: selectedMicrophone}] : devices.devices.map((device) => ({
		value: device.deviceId, label: device.label || `Device ${device.deviceId.slice(0, 10)}`,
	}));
	const languageComboboxOptions: SettingsComboboxOption[] = languageOptions.map((option) => ({
		value: option.code, label: option.native, searchText: `${option.native} ${option.label} ${option.code}`,
	}));
	const providerComboboxOptions: SettingsComboboxOption[] = providerOptions.map((option) => ({
		value: option.id, label: option.label,
	}));

	return (<div className="space-y-3">
      <SettingsPanel title="Input & Provider" description="Choose the devices and transcription defaults used for new recording sessions.">
        <SettingsRow label="Microphone" description="Pick the audio input SpeechDesk should listen to by default.">
          <div className="w-full min-w-56 sm:w-64">
            <SettingsCombobox
	            value={devices.selectedDevice?.deviceId || ""}
	            onChange={setSelectedMicrophone}
	            options={microphoneOptions}
	            disabled={devices.devices.length === 0}
	            ariaLabel="Select microphone"
            />
          </div>
        </SettingsRow>

        <SettingsRow label="Language" description="Available languages follow the selected provider’s capabilities.">
          <div className="w-full min-w-56 sm:w-64">
            <SettingsCombobox
	            value={language}
	            onChange={setLanguage}
	            options={languageComboboxOptions}
	            ariaLabel="Default language"
	            searchable
	            searchPlaceholder="Search languages"
            />
          </div>
        </SettingsRow>

        <SettingsRow
	        label="Provider"
	        description={`Current session provider: ${providerOptions.find((option) => option.id === provider)?.label || provider}.`}
	        noBorder
        >
          <div className="w-full min-w-56 sm:w-64">
            <SettingsCombobox
	            value={preferredProvider}
	            onChange={(value) => setProvider(value as typeof provider)}
	            options={providerComboboxOptions}
	            ariaLabel="Default transcription provider"
            />
          </div>
        </SettingsRow>
      </SettingsPanel>

      <SettingsPanel title="Appearance" description="Visual defaults for how SpeechDesk looks on this machine.">
        <SettingsRow label="Theme" description="Switch between light and dark appearance.">
          <SettingsChoiceGroup
	          value={theme}
	          onChange={(value) => setTheme(value as "light" | "dark")}
	          options={[{value: "dark", label: "Dark"}, {value: "light", label: "Light"}]}
          />
        </SettingsRow>

        <SettingsRow label="Zoom level" description="Scale the desktop UI without affecting your transcript content.">
          <SettingsChoiceGroup
	          value={String(zoom)}
	          onChange={(value) => setZoom(Number(value))}
	          options={zoomLevels.map((level) => ({value: String(level), label: `${level}%`}))}
          />
        </SettingsRow>

        <SettingsRow label="Compact mode" description="Use the smaller always-on-top window when you only need quick controls." noBorder>
          <SettingsSwitch checked={viewMode === "compact"} onChange={(checked) => setViewMode(checked ? "compact" : "normal")} ariaLabel="Compact mode"/>
        </SettingsRow>
      </SettingsPanel>

      <SettingsPanel title="Behavior" description="Defaults for how SpeechDesk handles transcript output during a session.">
        <SettingsRow label="Write mode" description="Type recognized text directly into the currently focused app.">
          <SettingsSwitch checked={writeMode} onChange={setWriteMode} ariaLabel="Write mode"/>
        </SettingsRow>

        <SettingsRow label="Confidence highlight" description="Visually mark low-confidence words for quick cleanup." noBorder>
          <SettingsSwitch checked={confidenceHighlight} onChange={setConfidenceHighlight} ariaLabel="Confidence highlight"/>
        </SettingsRow>
      </SettingsPanel>

      <SettingsPanel
	      title="Setup Assistant"
	      description="Verify that your self-hosted cloud setup, local speech, and microphone access are ready on this machine."
	      action={<SettingsTextButton onClick={() => void runSetupDiagnostics()} tone="accent">
		        {setupDiagnostics.isRunning ? "Running checks..." : "Run checks"}
		      </SettingsTextButton>}
      >
        <div className="-mx-4">
          <SetupStatusRow icon={Cloud} label={getProviderDisplayName("speechmatics")} item={setupDiagnostics.cloud}/>
          <SetupStatusRow icon={Shield} label="Local speech" item={setupDiagnostics.local}/>
          <SetupStatusRow icon={Mic} label="Microphone access" item={setupDiagnostics.microphone} noBorder/>
        </div>
      </SettingsPanel>
    </div>);
}

function SetupStatusRow({
	icon: Icon, label, item, noBorder = false,
}: {
	icon: typeof Cloud;
	label: string;
	item: {
		status: "ready" | "checking" | "warning" | "error";
		summary: string;
	};
	noBorder?: boolean;
}) {
	return (<div className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between ${noBorder ? "" : "border-b border-black/6 dark:border-white/6"}`}>
      <div className="flex gap-3">
        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-black/6 dark:bg-white/6">
          <Icon className="size-4 text-[#7878a0] dark:text-[#8b8ba8]"/>
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[#1a1a2e] dark:text-[#e8e8f2]">{label}</p>
          <p className="mt-1 text-xs leading-5 text-[#7878a0] dark:text-[#8b8ba8]">{item.summary}</p>
        </div>
      </div>
      <SetupStatusPill status={item.status}/>
    </div>);
}

function SetupStatusPill({status}: { status: "ready" | "checking" | "warning" | "error" }) {
	if (status === "ready") {
		return <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CircleCheckBig className="size-3.5"/>
        Ready
      </span>;
	}

	if (status === "checking") {
		return <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-[#7c5cfc]/12 px-2.5 py-1 text-xs font-medium text-[#5f42de]">
        <Loader2 className="size-3.5 animate-spin"/>
        Checking
      </span>;
	}

	if (status === "warning") {
		return <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
        <CircleAlert className="size-3.5"/>
        Verify
      </span>;
	}

	return <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-red-500/12 px-2.5 py-1 text-xs font-medium text-red-700 dark:text-red-300">
      <CircleAlert className="size-3.5"/>
      Needs setup
    </span>;
}
