<script setup lang="ts">
import { computed } from 'vue';
import { joinURL } from 'ufo';

const props = defineProps<{
	value: string;
}>();

const runtimeConfig = useRuntimeConfig();
const baseURL = computed(() => runtimeConfig.app.baseURL || '/');

// Only spin up <MDC> for block markdown (code fences, headings, lists, tables,
// blockquotes, or non-<br> HTML tags). Everything else renders via a fast pure
// inline pass so the API reference avoids hundreds of MDC parser instances.
const needsMdc = computed(() => {
	const value = props.value;
	if (value.includes('```') || value.includes('|')) return true;
	if (/^(?:#{1,6}\s|[-*+]\s|\d+\.\s|>\s)/m.test(value)) return true;
	// Route links with nested inline formatting (e.g. [`code`](/...) or [**bold**](/...)) to MDC.
	if (/\[[^\]]*[`*_][^\]]*\]\(/.test(value)) return true;
	const withoutCodeAndBr = value
		.replace(/`[^`]+`/g, '')
		.replace(/<br\s*\/?>/gi, '');
	return /<[a-z/!]/i.test(withoutCodeAndBr);
});

const hasInlineMarkup = computed(() => /[`*_[\n]|<br\s*\/?>/i.test(props.value));

function escapeHtml(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function resolveHref(href: string): string {
	if (!href.startsWith('/') || href.startsWith('//')) return href;
	const base = baseURL.value;
	if (base === '/' || href.startsWith(base)) return href;
	return joinURL(base, href);
}

function renderInline(value: string): string {
	const tokens: string[] = [];
	const stash = (html: string) => {
		const idx = tokens.length;
		tokens.push(html);
		return `\u0000${idx}\u0000`;
	};

	let out = value
		.replace(/`([^`]+)`/g, (_, code) => stash(`<code>${escapeHtml(code)}</code>`))
		.replace(/<br\s*\/?>/gi, () => stash('<br>'))
		.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) =>
			stash(`<a href="${escapeHtml(resolveHref(href))}">${escapeHtml(label)}</a>`),
		);

	out = escapeHtml(out)
		.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
		.replace(/(^|[^\w])_([^_\n]+)_(?=[^\w]|$)/g, '$1<em>$2</em>')
		.replace(/(^|[^\w])\*([^*\s][^*\n]*[^*\s]|[^*\s])\*(?=[^\w]|$)/g, '$1<em>$2</em>')
		.replace(/\n/g, '<br>');

	// eslint-disable-next-line no-control-regex
	return out.replace(/\u0000(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] ?? '');
}

const inlineHtml = computed(() => {
	if (needsMdc.value || !hasInlineMarkup.value) return '';
	return props.value
		.split(/\n{2,}/)
		.map(part => `<p>${renderInline(part)}</p>`)
		.join('');
});
</script>

<template>
	<MDC
		v-if="needsMdc"
		:value="value"
	/>
	<div
		v-else-if="hasInlineMarkup"
		v-html="inlineHtml"
	/>
	<ProseP v-else>
		{{ value }}
	</ProseP>
</template>
