import {useEffect, useRef, useState} from "react";
import {register, unregister} from "@tauri-apps/plugin-global-shortcut";
import {isTauriRuntime} from "../runtime/isTauri";


type UseGlobalShortcutOptions = {
	onPressed: () => void; onReleased?: () => void; hotkey: string;
};

/**
 * Registers a global keyboard shortcut (Option/Alt+Shift+S) that
 * fires even when the app window is not focused.
 */
export const useGlobalShortcut = ({onPressed, onReleased, hotkey}: UseGlobalShortcutOptions) => {
	const onPressedRef = useRef(onPressed);
	const onReleasedRef = useRef(onReleased);
	const keyDownRef = useRef(false);
	const [registrationError, setRegistrationError] = useState<string | null>(null);
	onPressedRef.current = onPressed;
	onReleasedRef.current = onReleased;

	useEffect(() => {
		if (!isTauriRuntime()) {
			return;
		}

		let isMounted = true;

		const setup = async () => {
			try {
				setRegistrationError(null);

				// Try to unregister first in case of zombie registrations from hot-reloads
				try { await unregister(hotkey); }
				catch { }

				if (!isMounted) return;

				await register(hotkey, (event) => {
					if (event.state === "Pressed") {
						if (keyDownRef.current) {
							return;
						}

						keyDownRef.current = true;
						onPressedRef.current();
						return;
					}

					if (event.state === "Released") {
						if (!keyDownRef.current) {
							return;
						}

						keyDownRef.current = false;
						onReleasedRef.current?.();
					}
				});
			}
			catch (err) {
				setRegistrationError(formatShortcutRegistrationError(hotkey, err));
				console.warn(`Failed to register global shortcut (${hotkey}):`, err);
			}
		};

		setup();

		return () => {
			isMounted = false;
			keyDownRef.current = false;
			unregister(hotkey).catch(() => { });
		};
	}, [hotkey]);

	return {
		registrationError,
	};
};

const formatShortcutRegistrationError = (hotkey: string, error: unknown): string => {
	const detail = error instanceof Error
		? error.message.trim()
		: (typeof error === "string" ? error.trim() : "");

	return detail
		? `Could not register ${hotkey}. The shortcut may already be in use or reserved by the system. ${detail}`
		: `Could not register ${hotkey}. The shortcut may already be in use or reserved by the system.`;
};
