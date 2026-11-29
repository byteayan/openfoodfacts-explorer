import { error, redirect } from '@sveltejs/kit';
import { DEFAULT_CONTENT_REF, getFaq, isValidContentRef, selectFaqLanguage } from '#lib/api/faq.js';
import { getStaticPageUrl } from '#lib/api/staticPages.js';
import { getLocaleForUrl } from '#lib/i18n/index.js';
import { getLanguageCode } from '#lib/settings.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, url, setHeaders }) => {
	const language = getLanguageCode(getLocaleForUrl(url));

	// `?ref=<branch>` previews an openfoodfacts-web branch before it is merged
	const preview = url.searchParams.get('ref');
	if (preview !== null && !isValidContentRef(preview)) {
		error(400, 'Invalid branch name');
	}

	const faq = await getFaq(fetch, preview ?? DEFAULT_CONTENT_REF);
	if (!faq) {
		if (preview !== null) error(404, 'No FAQ found on this branch');
		// Keep the FAQ reachable when the content can't be loaded
		redirect(307, getStaticPageUrl('faq', language).href);
	}

	if (preview === null) {
		setHeaders({ 'cache-control': 'public, max-age=300' });
	}

	return {
		language,
		preview,
		categories: selectFaqLanguage(faq, language)
	};
};
