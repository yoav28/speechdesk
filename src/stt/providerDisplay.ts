import {SttProviderId} from "./types";


const PROVIDER_DISPLAY_NAME: Record<SttProviderId, string> = {
	speechmatics: "Cloud", system: "Local",
};

export const getProviderDisplayName = (provider: SttProviderId): string => {
	return PROVIDER_DISPLAY_NAME[provider];
};
