import {LanguagePicker} from "../shared-ui/components/LanguagePicker";
import {saveLanguage} from "../Files.tsx";


type Props = {
	setLanguage: (language: string) => void
	languages: string[], language: string,
}


export const Language = ({languages, language, setLanguage}: Props) => {
	return <LanguagePicker
		label="Choose a Language"
		value={language}
		onChange={async (nextLanguage) => {
			setLanguage(nextLanguage);
			await saveLanguage(nextLanguage);
		}}
		options={languages.map((lang) => ({
			value: lang,
			label: lang,
		}))}
	/>;
}
