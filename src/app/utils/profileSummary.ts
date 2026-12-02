import {AppProfile} from "../../types";


export type ProfileBadge = {
	label: string;
	tone: "default" | "accent";
};

export const getProfileBadges = (
	profile: AppProfile,
	getProviderLabel: (provider: AppProfile["provider"]) => string,
	getLanguageLabel: (code: string) => string,
): ProfileBadge[] => {
	const badges: ProfileBadge[] = [{
		label: getProviderLabel(profile.provider), tone: "default",
	}, {
		label: getLanguageLabel(profile.language), tone: "default",
	}];

	if (profile.privateMode) {
		badges.push({label: "Local preferred", tone: "accent"});
	}

	if (profile.inkMode) {
		badges.push({label: "Write mode", tone: "accent"});
	}

	if (profile.confidenceHighlight) {
		badges.push({label: "Confidence highlight", tone: "default"});
	}

	if (!profile.systemFallbackEnabled) {
		badges.push({label: "Fallback off", tone: "default"});
	}

	return badges;
};
