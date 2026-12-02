import {TextItem} from "../../types";


const LOW_CONFIDENCE_THRESHOLD = 0.75;

export const isLowConfidenceToken = (token: TextItem): boolean => {
	return token.type === "word" && typeof token.confidence === "number" && token.confidence < LOW_CONFIDENCE_THRESHOLD;
};
