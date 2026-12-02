import {TranscriptOutput} from "../shared-ui/components/TranscriptOutput";
import {TextType} from "../types";


type props = {
	currentText: TextType; previewText: string; confidenceHighlight: boolean;
}

export default function Output({currentText, previewText, confidenceHighlight}: props) {
	return <TranscriptOutput currentText={currentText} previewText={previewText} confidenceHighlight={confidenceHighlight}/>;
}
