import {type ReactNode, useEffect, useMemo, useState} from "react";
import {type LucideIcon, Edit2, Trash2, X} from "lucide-react";
import {AppProfile} from "../../types";
import {useTranscription} from "../context/TranscriptionContext";
import {getLanguageOption} from "../context/display";
import {getProfileBadges} from "../utils/profileSummary";
import {SettingsCombobox, type SettingsComboboxOption} from "./SettingsCombobox";
import {getProviderLanguages} from "../../stt/provider";


export function Profiles() {
	const {
		profiles, activeApp, activeAppKey, activeAppWindowTitle, saveProfileForActiveApp, deleteProfile, updateProfile, preferredProvider, providerOptions,
		getProviderLabel, getLanguageLabel, language, writeMode, confidenceHighlight, privateMode, systemFallbackEnabled,
	} = useTranscription();

	const [showCreateModal, setShowCreateModal] = useState(false);
	const [editingProfileKey, setEditingProfileKey] = useState<string | null>(null);
	const [newProfileTitleContains, setNewProfileTitleContains] = useState("");
	const [modalError, setModalError] = useState<string | null>(null);
	const [inlineNotice, setInlineNotice] = useState<string | null>(null);
	const [editingLabel, setEditingLabel] = useState("");
	const [editingTitleContains, setEditingTitleContains] = useState("");
	const [editingProvider, setEditingProvider] = useState<AppProfile["provider"]>("system");
	const [editingLanguage, setEditingLanguage] = useState("en");

	const editingProfile = useMemo(() => profiles.find((profile) => profile.key === editingProfileKey) || null, [editingProfileKey, profiles],);
	const currentAppPreviewProfile = useMemo<AppProfile | null>(() => {
		if (!activeAppKey) {
			return null;
		}

		return {
			key: `preview_${activeAppKey}`, label: activeApp?.process_name || activeAppKey, matcher: {
				appKey: activeAppKey,
			}, provider: preferredProvider, language, inkMode: writeMode, confidenceHighlight, privateMode, systemFallbackEnabled,
		};
	}, [activeApp?.process_name, activeAppKey, confidenceHighlight, language, preferredProvider, privateMode, systemFallbackEnabled, writeMode]);
	const previewProfile = useMemo<AppProfile | null>(() => {
		if (!currentAppPreviewProfile) {
			return null;
		}

		return {
			...currentAppPreviewProfile,
			matcher: {
				...currentAppPreviewProfile.matcher, titleContains: newProfileTitleContains.trim() || undefined,
			},
			label: newProfileTitleContains.trim()
				? `${currentAppPreviewProfile.label}: ${newProfileTitleContains.trim()}`
				: currentAppPreviewProfile.label,
		};
	}, [currentAppPreviewProfile, newProfileTitleContains]);
	const profileProviderOptions = useMemo<SettingsComboboxOption[]>(() => {
		return providerOptions.map((option) => ({
			value: option.id, label: option.label,
		}));
	}, [providerOptions]);
	const editingLanguageOptions = useMemo<SettingsComboboxOption[]>(() => {
		return getProviderLanguages(editingProvider).map((code) => {
			const option = getLanguageOption(code);
			return {
				value: option.code, label: option.label, description: option.native, searchText: `${option.label} ${option.native}`,
			};
		});
	}, [editingProvider]);
	const activeMatchesCount = useMemo(() => {
		return profiles.filter((profile) => profileMatchesCurrentFocus(profile, activeAppKey, activeAppWindowTitle)).length;
	}, [activeAppKey, activeAppWindowTitle, profiles]);
	useEffect(() => {
		setInlineNotice(null);
	}, [activeAppKey]);

	const openEditModal = (profile: AppProfile) => {
		setEditingProfileKey(profile.key);
		setEditingLabel(profile.label);
		setEditingTitleContains(profile.matcher.titleContains || "");
		setEditingProvider(profile.provider);
		setEditingLanguage(getValidProfileLanguage(profile.provider, profile.language));
		setModalError(null);
	};

	const closeCreateModal = () => {
		setShowCreateModal(false);
		setNewProfileTitleContains("");
		setModalError(null);
	};

	const closeEditModal = () => {
		setEditingProfileKey(null);
		setEditingLabel("");
		setEditingTitleContains("");
		setEditingProvider("system");
		setEditingLanguage("en");
		setModalError(null);
	};

	const createProfile = () => {
		const message = saveProfileForActiveApp(newProfileTitleContains);
		if (message) {
			setModalError(message);
			return;
		}

		setInlineNotice(`Saved profile for ${activeApp?.process_name || "the current app"}.`);
		closeCreateModal();
	};

	const saveCurrentAppProfile = () => {
		const message = saveProfileForActiveApp();
		if (message) {
			setInlineNotice(message);
			return;
		}

		setInlineNotice(`Saved profile for ${activeApp?.process_name || "the current app"}.`);
	};

	const saveProfileChanges = () => {
		if (!editingProfile) {
			return;
		}

		const nextLabel = editingLabel.trim() || editingProfile.label;
		updateProfile(editingProfile.key, {
			label: nextLabel, titleContains: editingTitleContains, provider: editingProvider, language: editingLanguage,
		});
		setInlineNotice(`Updated ${nextLabel}.`);
		closeEditModal();
	};

	return (<div className="flex h-full flex-col">
      <div className="border-b border-app-border-strong bg-app-panel-alt px-6 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold text-app-text-primary">Profiles</h2>
          <p className="text-sm text-app-text-muted">
            {profiles.length} {profiles.length === 1 ? "profile" : "profiles"} • {activeMatchesCount > 0 ? `${activeMatchesCount} matching` : "no active match"} • {activeApp?.process_name || "no active app"}
          </p>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
	            onClick={saveCurrentAppProfile}
	            disabled={!activeAppKey}
	            className="rounded-full bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save current app
            </button>
            <button
	            onClick={() => setShowCreateModal(true)}
	            disabled={!activeAppKey}
	            className="rounded-full border border-app-border-strong px-3 py-1.5 text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add window match
            </button>
          </div>
        </div>

	      {inlineNotice && <div className="mx-auto mt-2 max-w-5xl text-xs text-indigo-600 dark:text-indigo-200">{inlineNotice}</div>}
      </div>

      <div className="flex-1 overflow-auto bg-app-shell px-6 py-5">
        <div className="mx-auto max-w-5xl">
          {profiles.length === 0 ? (<ProfilesEmptyState activeAppKey={activeAppKey} onSaveCurrentApp={saveCurrentAppProfile}/>) : (<ul className="divide-y divide-app-border-strong">
                {profiles.map((profile) => {
	                const isActiveMatch = profileMatchesCurrentFocus(profile, activeAppKey, activeAppWindowTitle);
	                const isCurrentApp = activeAppKey === profile.matcher.appKey;
	                const matcherDescription = profile.matcher.titleContains
		                ? `Only applies when the window title includes "${profile.matcher.titleContains}".`
		                : "Applies to every window from this app.";

	                return (<li key={profile.key} className={isActiveMatch ? "bg-indigo-500/[0.03]" : ""}>
                    <div className="grid gap-3 py-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)_auto] lg:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-app-text-primary">{profile.label}</h4>
                          {isActiveMatch && <ProfileStatusPill tone="accent">Matching now</ProfileStatusPill>}
                          {!isActiveMatch && isCurrentApp && <ProfileStatusPill>App in focus</ProfileStatusPill>}
                        </div>
                        <p className="mt-1 text-sm text-app-text-secondary">{profile.matcher.appKey}</p>
                        <p className="mt-2 text-sm leading-6 text-app-text-muted">{matcherDescription}</p>
                      </div>

                      <div className="flex flex-wrap gap-2 lg:justify-end">
                        {getProfileBadges(profile, getProviderLabel, getLanguageLabel).map((badge) => <ProfileBadgePill
                          key={`${profile.key}-${badge.label}`}
                          tone={badge.tone}
                        >
                          {badge.label}
                        </ProfileBadgePill>)}
                      </div>

                      <div className="flex items-center gap-1.5 lg:justify-end">
                        <ProfileActionButton icon={Edit2} label="Edit" onClick={() => openEditModal(profile)}/>
                        <ProfileActionButton icon={Trash2} label="Delete" tone="danger" onClick={() => deleteProfile(profile.key)}/>
                      </div>
                    </div>
                  </li>);
                })}
              </ul>)}
        </div>
      </div>

			{showCreateModal && (<ModalLayout
				title="Add window match"
				description="Narrow the current app profile to only the windows whose title contains a specific phrase."
				onClose={closeCreateModal}
			>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-app-text-secondary">Detected application</label>
              <input
	              type="text"
	              readOnly
	              value={activeApp?.process_name || "No active app detected"}
	              className="w-full rounded-2xl border border-app-border-strong bg-app-panel px-3 py-2 text-sm text-app-text-muted"
              />
              <p className="mt-1 text-xs text-app-text-muted">Focus another app, then return here to capture it.</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-app-text-secondary">Window title contains</label>
              <input
	              type="text"
	              value={newProfileTitleContains}
	              onChange={(event) => setNewProfileTitleContains(event.target.value)}
	              placeholder={activeAppWindowTitle || "e.g. Draft, Inbox, Meeting notes"}
	              className="w-full rounded-2xl border border-app-border-strong bg-app-panel px-3 py-2 text-sm text-app-text-secondary focus:ring-2 focus:ring-indigo-500/40 focus:outline-none"
              />
              <p className="mt-1 text-xs text-app-text-muted">Leave this empty to match every window from the detected app.</p>
            </div>

            <div className="border-t border-app-border-strong pt-4">
              <p className="text-sm font-medium text-app-text-secondary">Settings that will be saved</p>
	            <div className="mt-3 flex flex-wrap gap-2">
	              {previewProfile ? getProfileBadges(previewProfile, getProviderLabel, getLanguageLabel).map((badge) => <ProfileBadgePill
		              key={badge.label}
		              tone={badge.tone}
	              >
		              {badge.label}
		            </ProfileBadgePill>) : <span className="text-sm text-app-text-muted">Focus another app to preview captured settings.</span>}
	            </div>
            </div>

	          {modalError && <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-200">{modalError}</p>}
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-app-border-strong pt-4">
            <button onClick={closeCreateModal} className="rounded-full px-4 py-2 text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted">
              Cancel
            </button>
            <button
	            onClick={createProfile}
	            disabled={!activeAppKey}
	            className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save profile
            </button>
          </div>
        </ModalLayout>)}

			{editingProfile && (<ModalLayout
				title="Edit profile"
				description="Rename the profile, adjust the optional title match, or change which provider and language it restores."
				onClose={closeEditModal}
			>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-app-text-secondary">Profile label</label>
              <input
	              type="text"
	              value={editingLabel}
	              onChange={(event) => setEditingLabel(event.target.value)}
	              className="w-full rounded-2xl border border-app-border-strong bg-app-panel px-3 py-2 text-sm text-app-text-secondary focus:ring-2 focus:ring-indigo-500/40 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-app-text-secondary">Provider</label>
              <SettingsCombobox
	              value={editingProvider}
	              onChange={(value) => {
		              const nextProvider = value as AppProfile["provider"];
		              setEditingProvider(nextProvider);
		              setEditingLanguage((current) => getValidProfileLanguage(nextProvider, current));
	              }}
	              options={profileProviderOptions}
	              ariaLabel="Profile provider"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-app-text-secondary">Language</label>
              <SettingsCombobox
	              value={editingLanguage}
	              onChange={setEditingLanguage}
	              options={editingLanguageOptions}
	              ariaLabel="Profile language"
	              searchable
	              searchPlaceholder="Search languages"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-app-text-secondary">Application key</label>
              <input
	              type="text"
	              readOnly
	              value={editingProfile.matcher.appKey}
	              className="w-full rounded-2xl border border-app-border-strong bg-app-panel px-3 py-2 text-sm text-app-text-muted"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-app-text-secondary">Window title contains</label>
              <input
	              type="text"
	              value={editingTitleContains}
	              onChange={(event) => setEditingTitleContains(event.target.value)}
	              placeholder="Match every window when left empty"
	              className="w-full rounded-2xl border border-app-border-strong bg-app-panel px-3 py-2 text-sm text-app-text-secondary focus:ring-2 focus:ring-indigo-500/40 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-app-border-strong pt-4">
            <button onClick={closeEditModal} className="rounded-full px-4 py-2 text-sm text-app-text-secondary transition-colors hover:bg-app-panel-muted">
              Cancel
            </button>
            <button
	            onClick={saveProfileChanges}
	            className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
            >
              Save changes
            </button>
          </div>
        </ModalLayout>)}
    </div>);
}

function ProfilesEmptyState({
	activeAppKey, onSaveCurrentApp,
}: {
	activeAppKey: string | null | undefined;
	onSaveCurrentApp: () => void;
}) {
	return (<div className="py-14 text-center">
      <p className="text-sm font-medium text-app-text-primary">No profiles saved</p>
      <p className="mt-2 text-sm text-app-text-muted">
        Save the currently focused app to create your first profile. Add a window title only when you need a narrower trigger.
      </p>
      <div className="mt-4">
        <button
	        onClick={onSaveCurrentApp}
	        disabled={!activeAppKey}
	        className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save current app
        </button>
      </div>
    </div>);
}

function ProfileBadgePill({
	children, tone,
}: {
	children: ReactNode;
	tone: "default" | "accent";
}) {
	return <span className={`rounded-full px-2.5 py-1 text-xs ${tone === "accent" ? "bg-indigo-500/10 font-medium text-indigo-500" : "bg-app-panel-muted text-app-text-secondary"}`}>{children}</span>;
}

function ProfileStatusPill({
	children, tone = "default",
}: {
	children: ReactNode;
	tone?: "default" | "accent";
}) {
	return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.14em] ${tone === "accent" ? "bg-indigo-500/10 text-indigo-500" : "bg-app-panel-muted text-app-text-muted"}`}>{children}</span>;
}

function ProfileActionButton({
	icon: Icon, label, onClick, tone = "default",
}: {
	icon: LucideIcon;
	label: string;
	onClick: () => void;
	tone?: "default" | "danger";
}) {
	return (<button
		type="button"
		onClick={onClick}
		className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${tone === "danger" ? "text-red-600 hover:bg-red-500/8 dark:text-red-300" : "text-app-text-muted hover:bg-app-panel-muted hover:text-app-text-secondary"}`}
	>
      <Icon className="size-3.5"/>
      <span>{label}</span>
    </button>);
}

function ModalLayout({
	title, description, onClose, children,
}: {
	title: string;
	description?: string;
	onClose: () => void;
	children: ReactNode;
}) {
	return (<div
		className="fixed inset-0 z-50 flex items-center justify-center bg-app-overlay px-4"
		onClick={(event) => {
			if (event.currentTarget === event.target) {
				onClose();
			}
		}}
	>
      <div className="relative w-full max-w-lg rounded-[26px] border border-app-border-strong bg-app-panel-alt p-6 shadow-[0_24px_80px_rgba(0,0,0,0.35)]">
        <button
	        type="button"
	        onClick={onClose}
	        className="absolute right-3 top-3 z-10 rounded-full bg-transparent p-2 text-app-text-muted transition-colors hover:bg-transparent hover:text-app-text-secondary"
	        aria-label={`Close ${title.toLowerCase()}`}
        >
          <X className="size-5"/>
        </button>

        <div className="mb-5 flex items-start gap-4">
          <div>
            <h3 className="text-lg font-semibold text-app-text-primary">{title}</h3>
            {description && <p className="mt-1.5 text-sm leading-6 text-app-text-muted">{description}</p>}
          </div>
        </div>
	      {children}
      </div>
    </div>);
}

function getValidProfileLanguage(provider: AppProfile["provider"], language: string): string {
	const supportedLanguages = getProviderLanguages(provider);
	if (supportedLanguages.includes(language)) {
		return language;
	}

	return supportedLanguages[0] || "en";
}

const profileMatchesCurrentFocus = (
	profile: AppProfile,
	activeAppKey: string | null | undefined,
	activeAppWindowTitle: string | null | undefined,
) => {
	if (!activeAppKey || profile.matcher.appKey !== activeAppKey) {
		return false;
	}

	const titleContains = profile.matcher.titleContains?.trim();
	if (!titleContains) {
		return true;
	}

	return activeAppWindowTitle?.toLowerCase().includes(titleContains.toLowerCase()) ?? false;
};
