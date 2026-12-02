import {useMemo, useState} from "react";
import {ArrowRight, Check, ExternalLink, Mic, Shield, Users} from "lucide-react";
import {useTranscription} from "../context/TranscriptionContext";


interface OnboardingProps {
	onComplete: () => void;
}


export function Onboarding({onComplete}: OnboardingProps) {
	const [currentStep, setCurrentStep] = useState(0);
	const {hotkey, preferredProvider, privateMode, setPrivateMode, setProvider} = useTranscription();

	const selectedMode = privateMode || preferredProvider === "system" ? "local" : "cloud";

	const applyMode = (mode: "cloud" | "local") => {
		if (mode === "local") {
			setProvider("system");
			setPrivateMode(true);
			return;
		}

		setPrivateMode(false);
		setProvider("speechmatics");
	};

	const modeOptions = useMemo(() => [{
		id: "cloud" as const,
		title: "Cloud",
		description: "Connect to your own broker deployment for cloud transcription.",
		supportingText: "Bring your own cloud broker and credentials.",
	}, {
		id: "local" as const,
		title: "Local",
		description: "Runs with the built-in speech engine inside your local runtime.",
		supportingText: "Recommended for published builds and privacy-sensitive use.",
	}], []);

	const steps = [{
		title: "Welcome to SpeechDesk", description: "Your desktop voice dictation and transcription companion", icon: Mic, content: (<div className="space-y-4">
          <p className="text-app-text-muted">
            SpeechDesk helps you turn speech into text quickly and efficiently. Whether you're writing emails, taking notes, or creating documents, SpeechDesk makes dictation fast and accurate.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-indigo-500/12 p-4">
              <div className="mb-2 flex size-8 items-center justify-center rounded-full bg-indigo-600">
                <Mic className="size-4 text-white"/>
              </div>
              <h4 className="mb-1 font-medium text-app-text-primary">Real-time Transcription</h4>
              <p className="text-sm text-app-text-muted">See your words appear as you speak</p>
            </div>
            <div className="rounded-xl bg-indigo-500/12 p-4">
              <div className="mb-2 flex size-8 items-center justify-center rounded-full bg-indigo-600">
                <ExternalLink className="size-4 text-white"/>
              </div>
              <h4 className="mb-1 font-medium text-app-text-primary">Write Mode</h4>
              <p className="text-sm text-app-text-muted">Dictate directly into any app</p>
            </div>
          </div>
        </div>),
		}, {
			title: "Choose Your Mode", description: "Select how SpeechDesk processes your voice", icon: Shield, content: (<div className="space-y-4">
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
            <p className="text-sm text-indigo-950 dark:text-indigo-100">
              Start with the mode that fits this machine right now. You can switch between Local and Cloud any time in Settings without losing the rest of your setup.
            </p>
          </div>

          <div className="space-y-3">
		        {modeOptions.map((option) => {
			        const isSelected = selectedMode === option.id;
			        return (<button
				        key={option.id}
				        type="button"
				        onClick={() => applyMode(option.id)}
				        className={`w-full rounded-xl border p-4 text-left transition-colors ${isSelected ? "border-indigo-500/40 bg-indigo-500/12" : "border-app-border-strong bg-app-panel hover:border-app-text-dim"}`}
			        >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-app-text-primary">{option.title}</h4>
					            {option.id === "local" && <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[11px] font-medium text-indigo-500">Recommended</span>}
                    </div>
                    <p className="mt-1 text-sm text-app-text-muted">{option.description}</p>
                    <p className="mt-2 text-xs text-app-text-muted">{option.supportingText}</p>
                  </div>
						      <div className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border ${isSelected ? "border-indigo-600 bg-indigo-600 text-white" : "border-app-border-strong text-transparent"}`}>
                    <Check className="size-4"/>
                  </div>
                </div>
              </button>);
		        })}
          </div>

          <p className="text-sm text-app-text-muted">
            This isn&apos;t a permanent choice. SpeechDesk keeps the rest of your preferences intact when you change providers later.
          </p>
        </div>),
		}, {
		title: "Powerful Features", description: "Discover what makes SpeechDesk special", icon: Users, content: (<div className="space-y-4">
          <div className="rounded-xl bg-app-panel p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/12">
                <Users className="size-4 text-indigo-500"/>
              </div>
              <div>
                <h4 className="mb-1 font-medium text-app-text-primary">App Profiles</h4>
                <p className="text-sm text-app-text-muted">
                  Automatically apply different settings when you switch between apps. Perfect for multilingual users or different workflow contexts.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-app-panel p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/12">
                <ArrowRight className="size-4 text-indigo-500"/>
              </div>
              <div>
                <h4 className="mb-1 font-medium text-app-text-primary">Replacement Rules</h4>
                <p className="text-sm text-app-text-muted">
                  Transform spoken words into preferred text automatically. Say "comma" and see "," appear.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-app-panel p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/12">
                <Mic className="size-4 text-indigo-500"/>
              </div>
              <div>
                <h4 className="mb-1 font-medium text-app-text-primary">Global Hotkeys</h4>
                <p className="text-sm text-app-text-muted">
                  Start and stop recording from anywhere with keyboard shortcuts. Toggle or hold-to-talk modes available.
                </p>
              </div>
            </div>
          </div>
        </div>),
		}, {
			title: "You're All Set!", description: "Ready to start dictating", icon: Check, content: (<div className="space-y-6 text-center">
          <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-green-100">
            <Check className="size-10 text-green-600"/>
          </div>
	          <div>
	            <p className="mb-4 text-app-text-muted">
	              You're ready to start using SpeechDesk! Press the record button or use the global hotkey
	              <code className="mx-1 rounded bg-app-panel px-2 py-1 text-sm text-app-text-primary">{hotkey}</code>
	              to begin your first transcription.
	            </p>
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
              <h4 className="mb-2 font-medium text-indigo-950 dark:text-indigo-100">Quick Tips</h4>
              <ul className="space-y-1 text-left text-sm text-indigo-900 dark:text-indigo-200">
                <li>• Enable Write Mode to dictate directly into other apps</li>
                <li>• View your transcript history to reuse previous dictations</li>
                <li>• Create app profiles for automatic context switching</li>
                <li>• Use Compact Mode for a minimal, always-on-top experience</li>
              </ul>
            </div>
          </div>
        </div>),
	},];

	const currentStepData = steps[currentStep];
	const Icon = currentStepData.icon;

	return (<div className="fixed inset-0 z-50 flex items-center justify-center bg-app-overlay px-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg bg-white shadow-xl dark:rounded-2xl dark:border dark:border-app-border-strong dark:bg-app-panel-alt dark:shadow-[0_24px_80px_rgba(0,0,0,0.35)]">
        <div className="border-b border-zinc-200 p-6 dark:border-app-border-strong">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-500/12">
              <Icon className="size-6 text-indigo-600 dark:text-indigo-500"/>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-app-text-primary">{currentStepData.title}</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-app-text-muted">{currentStepData.description}</p>
            </div>
          </div>

          <div className="mt-6 flex gap-2">
            {steps.map((_, index) => (<div
		            key={index}
		            className={`h-1.5 flex-1 rounded-full transition-colors ${index === currentStep ? "bg-indigo-600 dark:bg-indigo-500" : index < currentStep ? "bg-indigo-200 dark:bg-indigo-300/60" : "bg-zinc-200 dark:bg-app-panel-muted"}`}
	            />))}
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">{currentStepData.content}</div>

        <div className="flex items-center justify-between border-t border-zinc-200 p-6 dark:border-app-border-strong">
          <button
	          onClick={() => currentStep > 0 && setCurrentStep(currentStep - 1)}
	          disabled={currentStep === 0}
	          className="rounded-lg px-4 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:text-app-text-secondary dark:hover:bg-app-panel-muted"
          >
            Back
          </button>

          <div className="text-sm text-zinc-500 dark:text-app-text-muted">
            Step {currentStep + 1} of {steps.length}
          </div>

	        {currentStep < steps.length - 1 ? (<button
			        onClick={() => setCurrentStep(currentStep + 1)}
			        className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
		        >
              <span className="text-sm font-medium">Next</span>
              <ArrowRight className="size-4"/>
            </button>) : (<button
			        onClick={onComplete}
			        className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700"
		        >
              <span className="text-sm font-medium">Get Started</span>
              <Check className="size-4"/>
            </button>)}
        </div>
      </div>
    </div>);
}
