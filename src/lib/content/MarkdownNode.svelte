<script lang="ts">
	import type { Nodes, Paragraph } from 'mdast';
	import { calloutType, safeImageUrl, safeUrl, toPlainText } from './markdown';
	import MarkdownNode from './MarkdownNode.svelte';

	type Props = {
		node: Nodes;
		/** Site-relative links and images are resolved against this URL */
		base?: string;
		/** Added to Markdown heading depths so they fit under the page's own headings */
		headingOffset?: number;
		/** The Markdown the tree was parsed from, to show text that only looked like a directive */
		source?: string;
	};

	let { node, base, headingOffset = 1, source }: Props = $props();

	/**
	 * Prose like "e-mail:contact@…" parses as a `:contact` text directive. No inline component
	 * exists, so show the original characters.
	 */
	function originalText(target: Nodes): string {
		const start = target.position?.start.offset;
		const end = target.position?.end.offset;
		if (source !== undefined && start !== undefined && end !== undefined) {
			return source.slice(start, end);
		}
		return target.type === 'textDirective' ? `:${target.name}${toPlainText(target)}` : '';
	}

	const CALLOUT_CLASSES = {
		info: 'alert-info',
		success: 'alert-success',
		warning: 'alert-warning',
		error: 'alert-error'
	} as const;

	const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;

	function headingTag(depth: number) {
		return HEADING_TAGS[Math.min(5, depth + headingOffset - 1)];
	}

	function isDirectiveLabel(child: Nodes): child is Paragraph {
		return (
			child.type === 'paragraph' &&
			(child.data as { directiveLabel?: boolean } | undefined)?.directiveLabel === true
		);
	}

	/** remark-directive puts a `:::name[label]` label in a first paragraph */
	let label = $derived.by(() => {
		if (node.type !== 'containerDirective') return null;
		const first = node.children[0] as Nodes | undefined;
		return first && isDirectiveLabel(first) ? first : null;
	});

	let body = $derived.by((): Nodes[] => {
		if (!('children' in node)) return [];
		const children = node.children as Nodes[];
		return label ? children.slice(1) : children;
	});

	function isExternal(href: string) {
		return /^https?:\/\//.test(href);
	}
</script>

{#snippet children(nodes: Nodes[])}
	{#each nodes as child, index (index)}
		<MarkdownNode node={child} {base} {headingOffset} {source} />
	{/each}
{/snippet}

{#if node.type === 'root'}
	{@render children(body)}
{:else if node.type === 'paragraph'}
	<p>{@render children(body)}</p>
{:else if node.type === 'heading'}
	<svelte:element this={headingTag(node.depth)}>{@render children(body)}</svelte:element>
{:else if node.type === 'text'}
	{node.value}
{:else if node.type === 'emphasis'}
	<em>{@render children(body)}</em>
{:else if node.type === 'strong'}
	<strong>{@render children(body)}</strong>
{:else if node.type === 'delete'}
	<del>{@render children(body)}</del>
{:else if node.type === 'inlineCode'}
	<code>{node.value}</code>
{:else if node.type === 'code'}
	<pre><code>{node.value}</code></pre>
{:else if node.type === 'break'}
	<br />
{:else if node.type === 'thematicBreak'}
	<hr />
{:else if node.type === 'blockquote'}
	<blockquote>{@render children(body)}</blockquote>
{:else if node.type === 'list'}
	{#if node.ordered}
		<ol start={node.start ?? undefined}>{@render children(body)}</ol>
	{:else}
		<ul>{@render children(body)}</ul>
	{/if}
{:else if node.type === 'listItem'}
	<li>
		{#if typeof node.checked === 'boolean'}
			<input type="checkbox" class="checkbox checkbox-sm" checked={node.checked} disabled />
		{/if}
		{@render children(body)}
	</li>
{:else if node.type === 'link'}
	{@const href = safeUrl(node.url, base)}
	{#if href}
		<a
			{href}
			target={isExternal(href) ? '_blank' : undefined}
			rel={isExternal(href) ? 'noopener noreferrer' : undefined}>{@render children(body)}</a
		>
	{:else}
		<span>{@render children(body)}</span>
	{/if}
{:else if node.type === 'image'}
	{@const src = safeImageUrl(node.url, base)}
	{#if src}
		<img {src} alt={node.alt ?? ''} title={node.title ?? undefined} loading="lazy" />
	{:else if node.alt}
		<span>{node.alt}</span>
	{/if}
{:else if node.type === 'table'}
	<div class="overflow-x-auto">
		<table>
			{#if node.children[0]}
				<thead>
					<tr>
						{#each node.children[0].children as cell, column (column)}
							<th style:text-align={node.align?.[column] ?? undefined}>
								{@render children(cell.children as Nodes[])}
							</th>
						{/each}
					</tr>
				</thead>
			{/if}
			<tbody>
				{#each node.children.slice(1) as row, rowIndex (rowIndex)}
					<tr>
						{#each row.children as cell, column (column)}
							<td style:text-align={node.align?.[column] ?? undefined}>
								{@render children(cell.children as Nodes[])}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else if node.type === 'containerDirective' && node.name === 'callout'}
	<div
		role="note"
		class="not-prose my-4 alert block alert-soft {CALLOUT_CLASSES[
			calloutType(node.attributes?.type)
		]}"
	>
		{#if label}
			<p class="mb-1 font-semibold">{@render children(label.children as Nodes[])}</p>
		{/if}
		<div class="space-y-2">{@render children(body)}</div>
	</div>
{:else if node.type === 'containerDirective' && node.name === 'cards'}
	<div class="not-prose my-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		{@render children(body)}
	</div>
{:else if node.type === 'containerDirective' && node.name === 'card'}
	<div class="card border border-base-300 bg-base-100 shadow-sm">
		<div class="card-body gap-2">
			{#if label}
				<h3 class="card-title text-base">{@render children(label.children as Nodes[])}</h3>
			{/if}
			{@render children(body)}
		</div>
	</div>
{:else if node.type === 'leafDirective' && node.name === 'button'}
	{@const href = safeUrl(node.attributes?.href, base)}
	{#if href}
		<p class="not-prose my-4">
			<a class="btn btn-primary" {href}>{toPlainText(node)}</a>
		</p>
	{/if}
{:else if node.type === 'textDirective'}
	{originalText(node)}
{:else if node.type === 'containerDirective' || node.type === 'leafDirective'}
	<!-- Unknown component: keep its content, drop the wrapper -->
	{@render children(body)}
{:else if node.type === 'linkReference' || node.type === 'tableCell'}
	{@render children(body)}
{:else if node.type === 'imageReference' && node.alt}
	<span>{node.alt}</span>
{/if}
<!-- Not rendered on purpose: html (raw HTML), definitions and footnotes -->
