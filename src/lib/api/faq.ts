/**
 * The FAQ is written in Markdown in openfoodfacts-web (`data/faq/<lang>/*.md`) and compiled
 * into `data/faq.json` by `scripts/compile_faq.py`. Explorer reads that file and renders the
 * Markdown answers itself, instead of sending people to the main site's HTML page.
 */

export const CONTENT_RAW_BASE_URL =
	'https://raw.githubusercontent.com/openfoodfacts/openfoodfacts-web';
export const DEFAULT_CONTENT_REF = 'main';
export const FALLBACK_LANGUAGE = 'en';

export type FaqQuestion = {
	id: string;
	question: string;
	/** Markdown */
	answer: string;
};

export type FaqCategory = {
	id: string;
	title: string;
	icon: string;
	order: number;
	questions: FaqQuestion[];
	/** True when this category isn't translated yet and is shown in English */
	fallback: boolean;
};

type RawQuestion = { id?: unknown; question?: unknown; answer_markdown?: unknown };
type RawCategory = {
	id?: unknown;
	title?: unknown;
	icon?: unknown;
	order?: unknown;
	questions?: unknown;
};
export type RawFaq = Record<string, unknown>;

// Branch names as GitHub allows them, without `..` or a leading `-`
const CONTENT_REF_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9._/-]{0,99}$/;

/** A branch of openfoodfacts-web that can be previewed */
export function isValidContentRef(ref: string): boolean {
	return CONTENT_REF_PATTERN.test(ref) && !ref.includes('..') && !ref.endsWith('/');
}

export function getFaqUrl(ref: string = DEFAULT_CONTENT_REF): URL {
	if (!isValidContentRef(ref)) throw new Error('Invalid content ref');
	return new URL(`${CONTENT_RAW_BASE_URL}/${ref}/data/faq.json`);
}

/** Answers end with the `---` that separates questions in the source files */
function cleanAnswer(markdown: string): string {
	return markdown.replace(/\n\s*-{3,}\s*$/, '').trim();
}

function parseQuestion(raw: RawQuestion): FaqQuestion | null {
	if (
		typeof raw.id !== 'string' ||
		typeof raw.question !== 'string' ||
		typeof raw.answer_markdown !== 'string'
	) {
		return null;
	}
	return { id: raw.id, question: raw.question, answer: cleanAnswer(raw.answer_markdown) };
}

function parseCategories(raw: unknown, fallback: boolean): FaqCategory[] {
	if (!Array.isArray(raw)) return [];
	return raw.flatMap((entry: RawCategory) => {
		if (typeof entry?.id !== 'string' || typeof entry.title !== 'string') return [];
		const questions = Array.isArray(entry.questions)
			? entry.questions.map(parseQuestion).filter((question) => question !== null)
			: [];
		if (questions.length === 0) return [];
		return [
			{
				id: entry.id,
				title: entry.title,
				icon: typeof entry.icon === 'string' ? entry.icon : '',
				order: typeof entry.order === 'number' ? entry.order : Number.MAX_SAFE_INTEGER,
				questions,
				fallback
			}
		];
	});
}

/**
 * The FAQ in one language. A category that isn't translated yet is taken from English and
 * marked with `fallback`, so readers still see every topic.
 */
export function selectFaqLanguage(faq: RawFaq, language: string): FaqCategory[] {
	const english = parseCategories(faq[FALLBACK_LANGUAGE], language !== FALLBACK_LANGUAGE);
	if (language === FALLBACK_LANGUAGE) return english.sort((a, b) => a.order - b.order);

	const translated = parseCategories(faq[language], false);
	const translatedIds = new Set(translated.map((category) => category.id));
	const missing = english.filter((category) => !translatedIds.has(category.id));

	return [...translated, ...missing].sort((a, b) => a.order - b.order);
}

export async function getFaq(
	fetch: typeof globalThis.fetch,
	ref: string = DEFAULT_CONTENT_REF
): Promise<RawFaq | null> {
	try {
		const response = await fetch(getFaqUrl(ref), { signal: AbortSignal.timeout(8000) });
		if (!response.ok) return null;
		const data: unknown = await response.json();
		return data && typeof data === 'object' && !Array.isArray(data) ? (data as RawFaq) : null;
	} catch {
		return null;
	}
}
