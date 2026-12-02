import {BarChart3, Keyboard, Settings as SettingsIcon, Volume2} from "lucide-react";
import {type LucideIcon} from "lucide-react";
import {useState} from "react";
import {GeneralSettingsTab} from "./settings/GeneralSettingsTab";
import {HotkeySettingsTab} from "./settings/HotkeySettingsTab";
import {SilenceSettingsTab} from "./settings/SilenceSettingsTab";
import {UsageSettingsTab} from "./settings/UsageSettingsTab";

type SettingsTabId = "general" | "hotkey" | "silence" | "usage";

const SETTINGS_TABS: Array<{
	id: SettingsTabId;
	label: string;
	title: string;
	description: string;
	icon: LucideIcon;
}> = [{
	id: "general", label: "General", title: "General", description: "Appearance, input, provider, and transcript behavior defaults.", icon: SettingsIcon,
}, {
	id: "hotkey", label: "Hotkeys", title: "Hotkeys", description: "Manage the global shortcuts used for recording, write mode, and pausing or resuming.", icon: Keyboard,
}, {
	id: "silence", label: "Silence", title: "Silence Automation", description: "Control how SpeechDesk reacts when speech stops mid-session.", icon: Volume2,
}, {
	id: "usage", label: "Usage", title: "Usage", description: "Review transcription time and session history.", icon: BarChart3,
},];

export function Settings() {
	const [activeTab, setActiveTab] = useState<SettingsTabId>("general");
	const activeTabMeta = SETTINGS_TABS.find((tab) => tab.id === activeTab) || SETTINGS_TABS[0];

	return (<div className="flex h-full flex-col bg-[#f4f4fc] text-[#1a1a2e] dark:bg-[#0c0c14] dark:text-[#e8e8f2] md:flex-row">
      <aside className="overflow-x-auto border-b border-black/8 bg-[#ebebf5] dark:border-white/7 dark:bg-[#0f0f1a] md:w-48 md:shrink-0 md:overflow-visible md:border-b-0 md:border-r">
        <div className="px-4 pb-2 pt-4">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6f6f93] dark:text-[#5a5a78]">Settings</p>
        </div>

        <nav className="flex gap-1 px-2 pb-2 md:flex-col md:px-3">
          {SETTINGS_TABS.map((tab) => {
	          const Icon = tab.icon;
	          const isActive = tab.id === activeTab;

	          return (<button
		          key={tab.id}
		          type="button"
		          onClick={() => setActiveTab(tab.id)}
		          className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors md:w-full ${isActive ? "bg-[#7c5cfc]/14 text-[#5f42de] shadow-[inset_0_0_0_1px_rgba(124,92,252,0.14)]" : "text-[#4f4f72] hover:bg-black/[0.045] hover:text-[#1f1f35] dark:text-[#8b8ba8] dark:hover:text-[#c8c8e0]"}`}
	          >
              <Icon className={`size-4 shrink-0 ${isActive ? "text-[#5f42de]" : "text-[#6f6f93] dark:text-[#5a5a78]"}`}/>
              <span>{tab.label}</span>
            </button>);
          })}
        </nav>
      </aside>

      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div key={activeTab} className="speechdesk-tab-transition mx-auto max-w-3xl">
          <header className="mb-5">
              <h2 className="text-xl font-medium text-[#1a1a2e] dark:text-[#e8e8f2]">{activeTabMeta.title}</h2>
              <p className="mt-1 text-sm text-[#7878a0] dark:text-[#8b8ba8]">{activeTabMeta.description}</p>
            </header>

          {activeTab === "general" && <GeneralSettingsTab/>}
          {activeTab === "hotkey" && <HotkeySettingsTab/>}
          {activeTab === "silence" && <SilenceSettingsTab/>}
          {activeTab === "usage" && <UsageSettingsTab/>}
        </div>
      </div>
    </div>);
}
