import {providerLanguageCodes} from "../Data";
import {SpeechmaticsClient} from "./speechmaticsClient";
import {WebSpeechClient} from "./webSpeechClient";
import {RealtimeSttClient, SpeechmaticsSessionAuth, SttProviderId} from "./types";


export const DEFAULT_STT_PROVIDER: SttProviderId = "system";

export const getProviderLanguages = (provider: SttProviderId): string[] => {
	return providerLanguageCodes[provider];
};

export const isLanguageSupported = (provider: SttProviderId, code: string): boolean => {
	return getProviderLanguages(provider).includes(code);
};

type ProviderAuth = {
	getSpeechmaticsAuth: () => Promise<SpeechmaticsSessionAuth>;
};

export const createSttClient = (provider: SttProviderId, auth: ProviderAuth): RealtimeSttClient => {
	if (provider === "system") {
		return new WebSpeechClient();
	}

	return new SpeechmaticsClient(auth.getSpeechmaticsAuth);
};
