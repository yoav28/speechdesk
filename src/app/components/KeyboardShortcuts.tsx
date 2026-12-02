import {type MouseEvent} from "react";
import {ExternalLink, Keyboard, Mic, Pause, type LucideIcon, X} from "lucide-react";
import {useTranscription} from "../context/TranscriptionContext";


interface KeyboardShortcutsProps {
	onClose: () => void;
}

type ShortcutSection = {
	title?: string;
	description: string;
	items: ShortcutItem[];
};

type ShortcutItem = {
	title: string;
	description: string;
	keys: string[];
	icon: LucideIcon;
};

export function KeyboardShortcuts({onClose}: KeyboardShortcutsProps) {
	const {hotkey, writeModeHotkey, pauseResumeHotkey, hotkeyMode} = useTranscription();

	const shortcutSections: ShortcutSection[] = [{
		description: "The shortcuts you will use while capturing or routing speech.",
		items: [{
			title: hotkeyMode === "hold" ? "Talk while held" : "Start or stop recording",
			description: hotkeyMode === "hold" ? "SpeechDesk records only while the shortcut stays pressed." : "Use the same shortcut to start a session and stop it when you are done.",
			keys: toKeys(hotkey),
			icon: Mic,
		}, {
			title: "Pause or resume",
			description: "Pause an active session or continue the one already in progress.",
			keys: toKeys(pauseResumeHotkey),
			icon: Pause,
		}, {
			title: "Toggle Write Mode",
			description: "Send recognized text into the focused app without leaving dictation.",
			keys: toKeys(writeModeHotkey),
			icon: ExternalLink,
		}],
	}, {
		description: "Quick keyboard actions available while SpeechDesk is focused.",
		items: [{
			title: "Open this guide",
			description: "Bring the shortcut reference back whenever you need a refresher.",
			keys: ["?"],
			icon: Keyboard,
		}, {
			title: "Close dialogs",
			description: "Dismiss this guide or cancel the current shortcut capture flow.",
			keys: ["Esc"],
			icon: X,
		}],
	}];

	const closeIfBackdrop = (event: MouseEvent<HTMLDivElement>) => {
		if (event.target === event.currentTarget) {
			onClose();
		}
	};

	return (<div className="fixed inset-0 z-50 bg-app-overlay/90 px-4 py-5 backdrop-blur-sm sm:px-6">
      <div className="flex min-h-full items-center justify-center" onMouseDown={closeIfBackdrop}>
        <div
	        role="dialog"
	        aria-modal="true"
	        aria-label="Keyboard shortcuts"
	        className="relative flex max-h-[min(84vh,720px)] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-zinc-200/80 bg-white shadow-[0_28px_100px_rgba(15,23,42,0.22)] dark:border-app-border-strong dark:bg-app-panel-alt dark:shadow-[0_24px_84px_rgba(0,0,0,0.42)]"
        >
          <button
	          type="button"
	          onClick={onClose}
	          className="absolute right-4 top-4 z-10 rounded-full bg-transparent p-2 text-zinc-600 transition-colors hover:bg-transparent dark:bg-transparent dark:text-app-text-muted dark:hover:bg-transparent"
	          aria-label="Close keyboard shortcuts"
          >
            <X className="size-5"/>
          </button>

          <div className="flex-1 overflow-auto">
            <div className="min-h-full px-5 pb-5 pt-10 sm:px-6 sm:pb-6 sm:pt-12">
              <div className="space-y-6">
                {shortcutSections.map((section) => (<section key={section.title ?? section.description}>
                    <header className={section.title ? "mb-4" : "mb-3"}>
                      {section.title && <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-zinc-500 dark:text-app-text-dim">{section.title}</h3>}
                      <p className={section.title ? "mt-1.5 text-sm leading-5 text-zinc-600 dark:text-app-text-muted" : "text-sm leading-5 text-zinc-600 dark:text-app-text-muted"}>
                        {section.description}
                      </p>
                    </header>

                    <div className="divide-y divide-zinc-200/80 dark:divide-app-border-strong">
                      {section.items.map((item) => <ShortcutRow key={item.title} item={item}/>)}
                    </div>
                  </section>))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>);
}

function ShortcutRow({item}: { item: ShortcutItem }) {
	const Icon = item.icon;

	return (<div className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 dark:bg-app-panel-muted dark:text-app-text-secondary">
          <Icon className="size-4"/>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-900 dark:text-app-text-primary">{item.title}</p>
          <p className="mt-1 text-sm leading-5 text-zinc-600 dark:text-app-text-muted">{item.description}</p>
        </div>
      </div>

      <ShortcutKeys keys={item.keys}/>
    </div>);
}

function ShortcutKeys({keys}: { keys: string[] }) {
	return (<div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
      {keys.map((key, index) => (<div key={`${key}-${index}`} className="flex items-center gap-1.5">
          <kbd className="min-w-8 rounded-lg border border-zinc-300 bg-zinc-100 px-2 py-1.5 text-center font-mono text-[11px] font-medium text-zinc-700 shadow-[inset_0_-1px_0_rgba(255,255,255,0.7)] dark:border-app-border-strong dark:bg-app-panel-alt dark:text-app-text-secondary dark:shadow-none">
            {key}
          </kbd>
	        {index < keys.length - 1 && <span className="text-xs font-medium text-zinc-400 dark:text-app-text-dim">+</span>}
        </div>))}
    </div>);
}

const toKeys = (shortcut: string) => shortcut.split("+").filter(Boolean);
