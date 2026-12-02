import {useEffect, useState} from "react";
import {Outlet, useLocation, useNavigate} from "react-router";
import {useShellState} from "../context/TranscriptionContext";
import {KeyboardShortcuts} from "./KeyboardShortcuts";
import {Onboarding} from "./Onboarding";
import {Sidebar} from "./Sidebar";
import {AppNotifications} from "./AppNotifications";


export function Root() {
	const {viewMode, showOnboarding, completeOnboarding} = useShellState();
	const location = useLocation();
	const navigate = useNavigate();
	const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);

	useEffect(() => {
		if (viewMode === "compact" && location.pathname !== "/") {
			navigate("/", {replace: true});
		}
	}, [location.pathname, navigate, viewMode]);

	useEffect(() => {
		const openShortcuts = () => {
			setShowKeyboardShortcuts(true);
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement | null;
			const isEditable = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
			if (isEditable) {
				return;
			}

			if (event.key === "Escape" && showKeyboardShortcuts) {
				setShowKeyboardShortcuts(false);
				return;
			}

			if (event.key === "?" || (event.key === "/" && event.shiftKey)) {
				event.preventDefault();
				openShortcuts();
			}
		};

		window.addEventListener("speechdesk:open-shortcuts", openShortcuts);
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("speechdesk:open-shortcuts", openShortcuts);
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [showKeyboardShortcuts]);

	if (showOnboarding) {
		return <Onboarding onComplete={completeOnboarding}/>;
	}

	if (viewMode === "compact") {
		return (<>
	      <div className="size-full bg-white dark:bg-app-shell dark:text-app-text-primary">
          <div key={location.pathname} className="speechdesk-page-transition size-full">
            <Outlet/>
          </div>
        </div>
		    <AppNotifications/>
		    {showKeyboardShortcuts && <KeyboardShortcuts onClose={() => setShowKeyboardShortcuts(false)}/>}
      </>);
	}

	return (<>
      <div className="flex size-full bg-zinc-50 dark:bg-app-shell dark:text-app-text-primary">
	        <Sidebar/>
        <main className="flex min-h-0 flex-1">
          <div key={location.pathname} className="speechdesk-page-transition flex min-h-0 flex-1 flex-col">
            <Outlet/>
          </div>
        </main>
      </div>
	    <AppNotifications/>
	    {showKeyboardShortcuts && <KeyboardShortcuts onClose={() => setShowKeyboardShortcuts(false)}/>}
    </>);
}
