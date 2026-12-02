import {AlertCircle, CheckCircle2, Info, X} from "lucide-react";
import {useNotificationsState} from "../context/TranscriptionContext";


export function AppNotifications() {
	const {dismissNotification, notifications} = useNotificationsState();

	if (notifications.length === 0) {
		return null;
	}

	return (<div
		aria-live="polite"
		aria-atomic="true"
		className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
	>
      {notifications.map((notification) => {
	      const toneClasses = notification.tone === "success"
		      ? "border-emerald-500/20 bg-emerald-500/12 text-emerald-950 dark:text-emerald-100"
		      : notification.tone === "error"
			      ? "border-red-500/20 bg-red-500/12 text-red-950 dark:text-red-100"
			      : "border-zinc-200 bg-white/95 text-zinc-900 dark:border-app-border-strong dark:bg-app-panel-alt dark:text-app-text-primary";
	      const Icon = notification.tone === "success" ? CheckCircle2 : notification.tone === "error" ? AlertCircle : Info;

	      return (<div
		      key={notification.id}
		      className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.45)] backdrop-blur-sm ${toneClasses}`}
	      >
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 size-4 shrink-0"/>
              <div className="min-w-0 flex-1">
                {notification.title ? <p className="text-sm font-medium">{notification.title}</p> : null}
                <p className={`text-sm ${notification.title ? "mt-1" : ""}`}>{notification.message}</p>
              </div>
              <button
	              type="button"
	              onClick={() => dismissNotification(notification.id)}
	              className="rounded-full p-1 transition-colors hover:bg-black/5 dark:hover:bg-white/8"
	              aria-label="Dismiss notification"
              >
                <X className="size-4"/>
              </button>
            </div>
          </div>);
      })}
    </div>);
}
