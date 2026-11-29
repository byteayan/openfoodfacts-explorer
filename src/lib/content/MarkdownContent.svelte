<script lang="ts">
	import { parseMarkdown } from './markdown';
	import MarkdownNode from './MarkdownNode.svelte';

	type Props = {
		/** Markdown source, with optional `:::callout`, `:::cards`/`:::card` and `::button` blocks */
		source: string;
		/** Site-relative links and images are resolved against this URL */
		base?: string;
		/** Added to Markdown heading depths so they fit under the page's own headings */
		headingOffset?: number;
	};

	let { source, base, headingOffset = 1 }: Props = $props();

	let tree = $derived(parseMarkdown(source));
</script>

<MarkdownNode node={tree} {base} {headingOffset} {source} />
