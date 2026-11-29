import { describe, expect, it, vi } from 'vitest';
import { getFaq, getFaqUrl, isValidContentRef, selectFaqLanguage, type RawFaq } from './faq';

const category = (id: string, order: number, title: string, questions = 1) => ({
	id,
	title,
	icon: '❓',
	order,
	file: `${order}-${id}.md`,
	questions: Array.from({ length: questions }, (_, index) => ({
		id: `${id}-${index}`,
		category_id: id,
		question: `${title} question ${index}`,
		answer_markdown: `Answer ${index}\n\n---`,
		answer_html: `<p>Answer ${index}</p>`
	}))
});

const faq: RawFaq = {
	en: [
		category('scores', 2, 'Scores'),
		category('account', 1, 'Account'),
		category('app', 3, 'App')
	],
	fr: [category('account', 1, 'Mon compte'), category('app', 3, 'Application')]
};

describe('selectFaqLanguage', () => {
	it('returns the translated categories in order', () => {
		const categories = selectFaqLanguage(faq, 'fr');
		expect(categories.map((c) => c.id)).toEqual(['account', 'scores', 'app']);
		expect(categories[0].title).toBe('Mon compte');
	});

	it('fills untranslated categories from English and marks them', () => {
		const categories = selectFaqLanguage(faq, 'fr');
		const scores = categories.find((c) => c.id === 'scores');
		expect(scores?.title).toBe('Scores');
		expect(scores?.fallback).toBe(true);
		expect(categories.filter((c) => c.fallback)).toHaveLength(1);
	});

	it('shows English for a language with no FAQ at all', () => {
		const categories = selectFaqLanguage(faq, 'pt');
		expect(categories).toHaveLength(3);
		expect(categories.every((c) => c.fallback)).toBe(true);
	});

	it('never marks English as a fallback', () => {
		expect(selectFaqLanguage(faq, 'en').some((c) => c.fallback)).toBe(false);
	});

	it('removes the separator that ends each answer', () => {
		expect(selectFaqLanguage(faq, 'en')[0].questions[0].answer).toBe('Answer 0');
	});

	it('skips malformed categories and questions', () => {
		const broken: RawFaq = {
			en: [
				{ id: 'no-title' },
				{ id: 'empty', title: 'Empty', questions: [] },
				{ id: 'bad', title: 'Bad', questions: [{ id: 'q', question: 'Q' }] },
				category('ok', 1, 'Ok'),
				null
			]
		};
		expect(selectFaqLanguage(broken, 'en').map((c) => c.id)).toEqual(['ok']);
		expect(selectFaqLanguage({ en: 'nope' }, 'en')).toEqual([]);
	});
});

describe('content refs', () => {
	it('accepts branch names', () => {
		expect(isValidContentRef('main')).toBe(true);
		expect(isValidContentRef('feat/faq-new-question')).toBe(true);
	});

	it('rejects paths and odd names', () => {
		expect(isValidContentRef('../main')).toBe(false);
		expect(isValidContentRef('main/../../evil')).toBe(false);
		expect(isValidContentRef('-rf')).toBe(false);
		expect(isValidContentRef('a b')).toBe(false);
		expect(isValidContentRef('')).toBe(false);
		expect(isValidContentRef('x'.repeat(101))).toBe(false);
	});

	it('builds the raw URL of faq.json on the branch', () => {
		expect(getFaqUrl('feat/x').href).toBe(
			'https://raw.githubusercontent.com/openfoodfacts/openfoodfacts-web/feat/x/data/faq.json'
		);
		expect(() => getFaqUrl('../x')).toThrow();
	});
});

describe('getFaq', () => {
	it('returns the parsed file', async () => {
		const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(faq)));
		expect(await getFaq(fetch)).toEqual(faq);
		expect(fetch.mock.calls[0][0].href).toContain('/main/data/faq.json');
	});

	it('returns null on HTTP errors, network errors and bad JSON', async () => {
		expect(await getFaq(vi.fn().mockResolvedValue(new Response('', { status: 404 })))).toBeNull();
		expect(await getFaq(vi.fn().mockRejectedValue(new Error('offline')))).toBeNull();
		expect(await getFaq(vi.fn().mockResolvedValue(new Response('[1, 2]')))).toBeNull();
		expect(await getFaq(vi.fn().mockResolvedValue(new Response('{oops')))).toBeNull();
	});
});
