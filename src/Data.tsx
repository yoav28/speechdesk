import {SttProviderId} from "./stt/types";


export const languages = [{language: 'English', code: 'en', native: 'English'}, {language: 'Spanish', code: 'es', native: 'Español'}, {
	language: 'French', code: 'fr', native: 'Français'
}, {language: 'Portuguese', code: 'pt', native: 'Português'}, {language: 'Arabic', code: 'ar', native: 'العربية'}, {
	language: 'Bashkir', code: 'ba', native: 'Башҡорт'
}, {language: 'Basque', code: 'eu', native: 'Euskara'}, {language: 'Belarusian', code: 'be', native: 'Беларуская'}, {
	language: 'Bengali', code: 'bn', native: 'বাংলা'
}, {language: 'Bulgarian', code: 'bg', native: 'Български'}, {language: 'Cantonese', code: 'yue', native: '粵語'}, {
	language: 'Catalan', code: 'ca', native: 'Català'
}, {language: 'Croatian', code: 'hr', native: 'Hrvatski'}, {language: 'Czech', code: 'cs', native: 'Čeština'}, {
	language: 'Danish', code: 'da', native: 'Dansk'
}, {language: 'Dutch', code: 'nl', native: 'Nederlands'}, {language: 'Esperanto', code: 'eo', native: 'Esperanto'}, {
	language: 'Estonian', code: 'et', native: 'Eesti'
}, {language: 'Finnish', code: 'fi', native: 'Suomi'}, {language: 'Galician', code: 'gl', native: 'Galego'}, {
	language: 'German', code: 'de', native: 'Deutsch'
}, {language: 'Greek', code: 'el', native: 'Ελληνικά'}, {language: 'Hebrew', code: 'he', native: 'עברית'}, {
	language: 'Hindi', code: 'hi', native: 'हिन्दी'
}, {language: 'Hungarian', code: 'hu', native: 'Magyar'}, {language: 'Indonesian', code: 'id', native: 'Bahasa Indonesia'}, {
	language: 'Interlingua', code: 'ia', native: 'Interlingua'
}, {language: 'Irish', code: 'ga', native: 'Gaeilge'}, {language: 'Italian', code: 'it', native: 'Italiano'}, {
	language: 'Japanese', code: 'ja', native: '日本語'
}, {language: 'Korean', code: 'ko', native: '한국어'}, {language: 'Latvian', code: 'lv', native: 'Latviešu'}, {
	language: 'Lithuanian', code: 'lt', native: 'Lietuvių'
}, {language: 'Malay', code: 'ms', native: 'Bahasa Melayu'}, {language: 'Maltese', code: 'mt', native: 'Malti'}, {
	language: 'Mandarin', code: 'cmn', native: '普通话'
}, {language: 'Marathi', code: 'mr', native: 'मराठी'}, {language: 'Mongolian', code: 'mn', native: 'Монгол'}, {
	language: 'Norwegian', code: 'no', native: 'Norsk'
}, {language: 'Persian', code: 'fa', native: 'فارسی'}, {language: 'Polish', code: 'pl', native: 'Polski'}, {
	language: 'Romanian', code: 'ro', native: 'Română'
}, {language: 'Russian', code: 'ru', native: 'Русский'}, {language: 'Slovakian', code: 'sk', native: 'Slovenčina'}, {
	language: 'Slovenian', code: 'sl', native: 'Slovenščina'
}, {language: 'Spanish & English', code: 'es (with domain=\'es-en\')', native: 'Español e Inglés'}, {
	language: 'Swahili', code: 'sw', native: 'Kiswahili'
}, {language: 'Swedish', code: 'sv', native: 'Svenska'}, {language: 'Tamil', code: 'ta', native: 'தமிழ்'}, {
	language: 'Thai', code: 'th', native: 'ไทย'
}, {language: 'Turkish', code: 'tr', native: 'Türkçe'}, {language: 'Ukrainian', code: 'uk', native: 'Українська'}, {
	language: 'Urdu', code: 'ur', native: 'اردو'
}, {language: 'Uyghur', code: 'ug', native: 'ئۇيغۇرچە'}, {language: 'Vietnamese', code: 'vi', native: 'Tiếng Việt'}, {
	language: 'Welsh', code: 'cy', native: 'Cymraeg'
},] as { language: string, code: string, native: string }[];

export const providerLanguageCodes: Record<SttProviderId, string[]> = {
	speechmatics: ["en", "es", "fr", "pt", "ar", "de", "it", "ja", "ko", "nl", "ru", "tr", "uk", "hi", "sv", "da", "fi", "no", "pl", "ro", "he", "id", "ms", "th", "vi", "el", "cs", "hu", "ca", "hr", "sl", "sk", "sw", "ta", "ur", "bn", "bg", "et", "lv", "lt", "fa", "mr", "mn", "cy", "yue", "cmn", "eu", "ga", "eo", "gl", "be", "ba", "ug", "mt", "ia"],
	system: ["en", "es", "fr",]
};
