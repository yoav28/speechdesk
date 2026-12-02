import {languages} from "../../Data";
import {getProviderDisplayName} from "../../stt/providerDisplay";
import {SttProviderId} from "../../stt/types";


export type LanguageOption = {
	code: string; label: string; native: string;
};

export const getLanguageOption = (code: string): LanguageOption => {
	const match = languages.find((language) => language.code === code);
	if (!match) {
		return {
			code, label: code, native: code,
		};
	}

	return {
		code: match.code, label: match.language, native: match.native,
	};
};

export const getLanguageLabel = (code: string): string => {
	return getLanguageOption(code).label;
};

export const getProviderLabel = (provider: SttProviderId): string => {
	return getProviderDisplayName(provider);
};
