import {ReplacementRule, TextItem} from "../types";


export const MAX_REPLACEMENT_RULES = 200;
export const MAX_REPLACEMENT_TEXT_LENGTH = 120;

const REPLACEMENT_TOKEN_REGEX = /\n|[\p{L}\p{N}']+|[^\s\p{L}\p{N}]/gu;

export const decodeReplacementRuleTarget = (value: string): string => {
	return value.replace(/\\n/g, "\n");
};

export const encodeReplacementRuleTarget = (value: string): string => {
	return value.replace(/\n/g, "\\n");
};

export const sanitizeReplacementRules = (value: unknown): ReplacementRule[] => {
	if (!Array.isArray(value)) {
		return [];
	}

	const next: ReplacementRule[] = [];
	for (const item of value) {
		if (next.length >= MAX_REPLACEMENT_RULES) {
			break;
		}

		const parsed = parseRule(item);
		if (!parsed) {
			continue;
		}

		next.push(parsed);
	}

	return next;
};

export const parseRule = (value: unknown): ReplacementRule | null => {
	if (!value || typeof value !== "object") {
		return null;
	}

	const candidate = value as {
		id?: unknown; source?: unknown; target?: unknown; matchCase?: unknown;
	};

	if (typeof candidate.id !== "string" || !candidate.id.trim()) {
		return null;
	}

	if (typeof candidate.source !== "string" || typeof candidate.target !== "string") {
		return null;
	}

	const source = candidate.source.trim();
	const target = decodeReplacementRuleTarget(candidate.target.trim());
	if (!source || !target) {
		return null;
	}

	if (source.length > MAX_REPLACEMENT_TEXT_LENGTH || target.length > MAX_REPLACEMENT_TEXT_LENGTH) {
		return null;
	}

	return {
		id: candidate.id, source, target, matchCase: Boolean(candidate.matchCase),
	};
};

export const applyReplacementRulesToTokens = (tokens: TextItem[], rules: ReplacementRule[]): TextItem[] => {
	if (tokens.length === 0 || rules.length === 0) {
		return tokens.map((token) => ({...token}));
	}

	const next: TextItem[] = [];
	for (const token of tokens) {
		if (token.type !== "word") {
			next.push({...token});
			continue;
		}

		const matched = rules.find((rule) => isRuleMatch(token.content, rule));
		if (!matched) {
			next.push({...token});
			continue;
		}

		const replacementTokens = tokenizeText(matched.target, token.confidence);
		if (replacementTokens.length === 0) {
			next.push({...token});
			continue;
		}

		for (const replacementToken of replacementTokens) {
			next.push(replacementToken);
		}
	}

	return next;
};

export const applyReplacementRulesToPreview = (text: string, rules: ReplacementRule[]): string => {
	if (!text.trim() || rules.length === 0) {
		return text;
	}

	const tokens = tokenizeText(text);
	const transformed = applyReplacementRulesToTokens(tokens, rules);
	return tokensToInlineText(transformed);
};

const tokenizeText = (text: string, confidence?: number): TextItem[] => {
	const pieces = String(text || "").match(REPLACEMENT_TOKEN_REGEX) || [];
	return pieces.map((piece) => ({
		type: isWord(piece) ? "word" : "punctuation", content: piece, confidence,
	}));
};

const tokensToInlineText = (tokens: TextItem[]): string => {
	let text = "";
	for (let i = 0; i < tokens.length; i += 1) {
		const token = tokens[i];
		if (!token) {
			continue;
		}

		if (token.type === "word" && shouldInsertSpaceBeforeWord(tokens[i - 1])) {
			text += " ";
		}

		text += token.content;
	}

	return text;
};

const shouldInsertSpaceBeforeWord = (previous?: TextItem): boolean => {
	if (!previous) {
		return false;
	}

	if (previous.type === "word") {
		return true;
	}

	return [".", "!", "?", ",", ";", ":"].includes(previous.content);
};

const isWord = (value: string): boolean => {
	return /^[\p{L}\p{N}']+$/u.test(value);
};

const isRuleMatch = (word: string, rule: ReplacementRule): boolean => {
	if (rule.matchCase) {
		return word === rule.source;
	}

	return word.toLocaleLowerCase() === rule.source.toLocaleLowerCase();
};
