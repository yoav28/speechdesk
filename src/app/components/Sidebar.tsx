import {History, Mic, Minimize2, Replace, Settings, Users} from "lucide-react";
import {Link, useLocation} from "react-router";
import {useShellState} from "../context/TranscriptionContext";

export function Sidebar() {
	const location = useLocation();
	const {setViewMode} = useShellState();
	const navItems = [{path: "/", icon: Mic, label: "Dictation"}, {path: "/history", icon: History, label: "History"}, {
		path: "/profiles", icon: Users, label: "Profiles"
	}, {path: "/replacement-rules", icon: Replace, label: "Rules"}, {path: "/settings", icon: Settings, label: "Settings"},];

	return (<aside className="flex w-48 flex-col border-r border-zinc-200 bg-white dark:border-app-border-strong dark:bg-app-sidebar">
      <div className="border-b border-zinc-200 p-4 dark:border-app-border-strong">
        <div className="flex items-center gap-2">
          <img src="/icon.png" alt="SpeechDesk icon" className="size-8 rounded-lg"/>
          <span className="font-semibold text-zinc-900 dark:text-app-text-primary">SpeechDesk</span>
        </div>
      </div>

      <nav className="flex-1 p-2">
        {navItems.map((item) => {
	        const Icon = item.icon;
	        const isActive = location.pathname === item.path;

	        return (<Link
		        key={item.path}
		        to={item.path}
		        className={`mb-1 flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${isActive ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/12 dark:text-indigo-500" : "text-zinc-700 hover:bg-zinc-100 dark:text-app-text-muted dark:hover:bg-app-panel-alt dark:hover:text-app-text-secondary"}`}
	        >
              <Icon className="size-4"/>
              <span className="text-sm">{item.label}</span>
            </Link>);
        })}
      </nav>

      <div className="border-t border-zinc-200 p-3 dark:border-app-border-strong">
        <button
	        onClick={() => setViewMode("compact")}
	        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-app-text-muted dark:hover:bg-app-panel-alt dark:hover:text-app-text-secondary"
        >
          <Minimize2 className="size-4"/>
          <span className="text-sm">Compact Mode</span>
        </button>
      </div>
    </aside>);
}
