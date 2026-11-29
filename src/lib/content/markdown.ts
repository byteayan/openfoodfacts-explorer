import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import type { Nodes, Root } from 'mdast';

const processor = unified().use(remarkParse).use(remarkGfm).use(remarkDirective);

/**
 * Parse Markdown into a syntax tree. The tree is rendered by `MarkdownContent.svelte`
 * node by node, so raw HTML in the source is never injected into the page.
 *
 * `:::name` blocks (remark-directive) are how content authors use Explorer components.
 */
export function parseMarkdown(source: string): Root {
	return processor.runSync(processor.parse(source)) as Root;
}

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Return a URL that is safe to put in an `href` or `src`, or null.
 * Site-relative URLs are resolved against `base` (the site the content was written for).
 */
export function safeUrl(url: string | null | undefined, base?: string): string | null {
	if (!url) return null;
	const trimmed = url.trim();
	if (trimmed.startsWith('#')) return trimmed;

	try {
		const resolved = base ? new URL(trimmed, base) : new URL(trimmed);
		return SAFE_PROTOCOLS.has(resolved.protocol) ? resolved.href : null;
	} catch {
		return null;
	}
}

/** Only images over HTTPS are shown */
export function safeImageUrl(url: string | null | undefined, base?: string): string | null {
	const safe = safeUrl(url, base);
	return safe?.startsWith('https://') ? safe : null;
}

/** The text of a node and its children, for search and labels */
export function toPlainText(node: Nodes): string {
	if ('value' in node && typeof node.value === 'string' && node.type !== 'html') {
		return node.value;
	}
	if ('children' in node) {
		return node.children.map((child) => toPlainText(child as Nodes)).join(' ');
	}
	return '';
}

export const CALLOUT_TYPES = ['info', 'success', 'warning', 'error'] as const;
export type CalloutType = (typeof CALLOUT_TYPES)[number];

export function calloutType(value: string | null | undefined): CalloutType {
	return CALLOUT_TYPES.find((type) => type === value) ?? 'info';
}
