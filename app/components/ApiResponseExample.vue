<script setup lang="ts">
import { useClipboard } from '@vueuse/core';

const props = defineProps<{
	responses: Array<{
		code: string;
		example?: unknown | null;
		exampleHtml?: string | null;
	}>;
	statusDescriptions: Record<number, string>;
}>();

const active = defineModel<string>('active', { default: '' });

const examples = computed(() =>
	props.responses.filter(response => response.exampleHtml),
);

const items = computed(() =>
	examples.value.map(response => ({
		label: response.code,
		value: response.code,
	})),
);

watch(examples, (next) => {
	if (!next.some(response => response.code === active.value) && next[0]) {
		active.value = next[0].code;
	}
}, { immediate: true });

const activeExample = computed(() =>
	examples.value.find(response => response.code === active.value) ?? examples.value[0],
);

const copyText = computed(() => {
	const source = activeExample.value?.example;
	return typeof source === 'string' ? source : JSON.stringify(source, null, 2);
});

const { copy, copied } = useClipboard({ copiedDuring: 2000 });
</script>

<template>
	<div
		v-if="examples.length > 0"
		class="border border-default rounded-md overflow-hidden bg-default"
	>
		<div class="flex items-center gap-3 px-3 py-2 border-b border-default bg-elevated">
			<span class="flex-1 text-xs font-medium text-muted uppercase tracking-wide">Response</span>
			<div class="flex shrink-0 items-center gap-2">
				<USelect
					v-if="examples.length > 1"
					v-model="active"
					:items="items"
					size="xs"
					variant="ghost"
					class="shrink-0 w-24"
				>
					<template #leading>
						<span
							class="size-2 rounded-full"
							:class="active.startsWith('2') ? 'bg-success' : 'bg-error'"
						/>
					</template>
				</USelect>
				<div
					v-else-if="activeExample"
					class="inline-flex items-center gap-2 font-mono text-xs"
				>
					<span
						class="size-2 rounded-full"
						:class="activeExample.code.startsWith('2') ? 'bg-success' : 'bg-error'"
					/>
					{{ activeExample.code }} {{ statusDescriptions[Number(activeExample.code)] || '' }}
				</div>
				<UButton
					:icon="copied ? 'i-material-symbols-check' : 'i-material-symbols-content-copy-outline'"
					color="neutral"
					variant="ghost"
					size="xs"
					:aria-label="copied ? 'Copied' : 'Copy response'"
					class="shrink-0"
					@click="copy(copyText)"
				/>
			</div>
		</div>
		<template
			v-for="response of examples"
			:key="response.code"
		>
			<div
				v-show="active === response.code"
				class="api-response-pre"
				v-html="response.exampleHtml"
			/>
		</template>
	</div>
</template>

<style>
/* The code region scrolls on its own if content can't fit, so an overflowing
   example never widens the panel, pushes the copy button away, or grows the page
   taller than the viewport. The background lives here (not on the pre) so it
   fills the whole scroll area, including space past the wrapped content. */
.api-response-pre {
	max-width: 100%;
	max-height: 400px;
	overflow: auto;
	background-color: var(--ui-bg-muted);
	scrollbar-width: thin;
	scrollbar-color: var(--ui-border-accented) transparent;
}

.api-response-pre::-webkit-scrollbar {
	width: 8px;
	height: 8px;
}

.api-response-pre::-webkit-scrollbar-thumb {
	background-color: var(--ui-border-accented);
	border-radius: 9999px;
}

.api-response-pre::-webkit-scrollbar-track {
	background: transparent;
}

.api-response-pre pre.shiki {
	border: 0 !important;
	border-radius: 0 !important;
	margin: 0 !important;
	padding: 0.75rem 1rem;
	font-size: 0.75rem;
	line-height: 1.5;
	background-color: transparent !important;
	/* Reflow long lines at whitespace so they wrap instead of scrolling, but
	   never split inside a token. A single token too wide to fit scrolls
	   horizontally (via the wrapper's overflow) rather than breaking mid-word. */
	white-space: pre-wrap;
	overflow-wrap: normal;
	word-break: normal;
}

/* Response uses the light syntax theme in light mode and the dark theme in
   dark mode, so it reads as a distinct surface from the dark request panel. */
.api-response-pre pre.shiki span {
	color: var(--shiki-light);
	background-color: var(--shiki-light-bg);
}

.dark .api-response-pre pre.shiki span {
	color: var(--shiki-dark);
	background-color: var(--shiki-dark-bg);
}
</style>
