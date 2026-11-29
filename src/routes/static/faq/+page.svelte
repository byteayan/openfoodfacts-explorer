<script lang="ts">
	import { _ } from '#lib/i18n/index.js';
	import { page } from '$app/state';
	import { STATIC_PAGES_BASE_URL } from '#lib/const.js';
	import MarkdownContent from '#lib/content/MarkdownContent.svelte';
	import IconMdiMagnify from '@iconify-svelte/mdi/magnify';
	import IconMdiTranslate from '@iconify-svelte/mdi/translate';
	import IconMdiGithub from '@iconify-svelte/mdi/github';
	import IconMdiCommentQuestionOutline from '@iconify-svelte/mdi/comment-question-outline';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let query = $state('');

	let normalizedQuery = $derived(query.trim().toLocaleLowerCase());

	let categories = $derived(
		data.categories
			.map((category) => ({
				...category,
				questions: normalizedQuery
					? category.questions.filter((question) =>
							`${question.question}\n${question.answer}`
								.toLocaleLowerCase()
								.includes(normalizedQuery)
						)
					: category.questions
			}))
			.filter((category) => category.questions.length > 0)
	);

	// Languages with no translated category have no folder in openfoodfacts-web
	let sourceLanguage = $derived(
		data.categories.some((category) => !category.fallback) ? data.language : 'en'
	);
	let ref = $derived(data.preview ?? 'main');
	let editUrl = $derived(
		`https://github.com/openfoodfacts/openfoodfacts-web/tree/${ref}/data/faq/${sourceLanguage}`
	);
	const SUGGEST_URL =
		'https://github.com/openfoodfacts/openfoodfacts-web/issues/new?template=new-faq-question.yml';
	const TRANSLATE_URL = 'https://translate.openfoodfacts.org/';
</script>

<svelte:head>
	<title>{$_('faq.title', { default: 'Frequently asked questions' })} - Open Food Facts</title>
</svelte:head>

<div class="mx-auto max-w-4xl px-4 py-4 sm:py-8">
	{#if data.preview}
		<div role="status" class="mb-6 alert alert-soft alert-warning">
			<span>
				{$_('faq.preview_notice', {
					default:
						'Preview of the {ref} branch of openfoodfacts-web. This content is not published yet.',
					values: { ref: data.preview }
				})}
			</span>
		</div>
	{/if}

	<header class="mb-6">
		<h1 class="text-3xl font-bold">
			{$_('faq.title', { default: 'Frequently asked questions' })}
		</h1>
		<p class="mt-2 text-base-content/70">
			{$_('faq.intro', {
				default:
					'Answers to common questions about Open Food Facts, the app, the scores and the data.'
			})}
		</p>
	</header>

	<label class="input mb-4 w-full">
		<IconMdiMagnify class="h-5 w-5 opacity-60" aria-hidden="true" />
		<span class="sr-only">{$_('faq.search_label', { default: 'Search the FAQ' })}</span>
		<input
			type="search"
			bind:value={query}
			placeholder={$_('faq.search_placeholder', { default: 'Search a question or a word' })}
		/>
	</label>

	<nav aria-label={$_('faq.topics', { default: 'Topics' })} class="mb-8 flex flex-wrap gap-2">
		{#each categories as category (category.id)}
			<a href="#{category.id}" class="btn rounded-full btn-soft btn-sm">
				<span aria-hidden="true">{category.icon}</span>
				{category.title}
			</a>
		{/each}
	</nav>

	{#each categories as category (category.id)}
		<section id={category.id} class="mb-10 scroll-mt-24">
			<h2 class="mb-3 flex items-center gap-2 text-xl font-semibold">
				<span aria-hidden="true">{category.icon}</span>
				{category.title}
			</h2>

			{#if category.fallback}
				<p class="mb-3 flex flex-wrap items-center gap-2 text-sm text-base-content/70">
					<span class="badge badge-soft badge-sm">EN</span>
					{$_('faq.fallback_notice', { default: 'Not translated yet, shown in English.' })}
					<a
						class="inline-flex link items-center gap-1"
						href={TRANSLATE_URL}
						target="_blank"
						rel="noopener noreferrer"
					>
						<IconMdiTranslate class="h-4 w-4" aria-hidden="true" />
						{$_('faq.help_translate', { default: 'Help translate' })}
					</a>
				</p>
			{/if}

			<div class="space-y-2">
				{#each category.questions as question (question.id)}
					<details
						id={question.id}
						class="collapse-arrow collapse border border-base-300 bg-base-100"
						open={page.url.hash === `#${question.id}` || undefined}
					>
						<summary class="collapse-title font-medium">{question.question}</summary>
						<div class="collapse-content">
							<div class="prose prose-sm max-w-none dark:prose-invert">
								<MarkdownContent
									source={question.answer}
									base={STATIC_PAGES_BASE_URL}
									headingOffset={3}
								/>
							</div>
						</div>
					</details>
				{/each}
			</div>
		</section>
	{:else}
		<p class="py-8 text-center text-base-content/70">
			{$_('faq.no_results', { default: 'No question matches your search.' })}
		</p>
	{/each}

	<footer class="mt-12 flex flex-wrap gap-2 border-t border-base-300 pt-6">
		<a
			class="btn gap-2 btn-outline btn-sm"
			href={SUGGEST_URL}
			target="_blank"
			rel="noopener noreferrer"
		>
			<IconMdiCommentQuestionOutline class="h-4 w-4" aria-hidden="true" />
			{$_('faq.suggest_question', { default: 'Suggest a question' })}
		</a>
		<a class="btn gap-2 btn-ghost btn-sm" href={editUrl} target="_blank" rel="noopener noreferrer">
			<IconMdiGithub class="h-4 w-4" aria-hidden="true" />
			{$_('faq.edit_on_github', { default: 'Edit these answers on GitHub' })}
		</a>
	</footer>
</div>
