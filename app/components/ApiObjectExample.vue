<script setup lang="ts">
import { useClipboard } from '@vueuse/core';

const props = defineProps<{
	label: string;
	example?: unknown | null;
	exampleHtml?: string | null;
	typescript?: string;
	typescriptHtml?: string;
}>();

const tabs = computed(() => {
	const out: Array<{ value: string; label: string; html: string | null | undefined; source: unknown }> = [];
	if (props.exampleHtml) out.push({ value: 'json', label: 'JSON', html: props.exampleHtml, source: props.example });
	if (props.typescriptHtml) out.push({ value: 'ts', label: 'TypeScript', html: props.typescriptHtml, source: props.typescript });
	return out;
});

const active = ref('json');
const activeTab = computed(() => tabs.value.find(tab => tab.value === active.value) ?? tabs.value[0]);
const copyText = computed(() => {
	const source = activeTab.value?.source;
	return typeof source === 'string' ? source : JSON.stringify(source, null, 2);
});
const { copy, copied } = useClipboard({ copiedDuring: 2000 });
</script>

<template>
	<div
		v-if="tabs.length > 0"
		class="border border-default rounded-md overflow-hidden bg-default"
	>
		<div class="flex items-center justify-between gap-3 px-3 py-2 border-b border-default bg-elevated">
			<span class="text-xs font-medium text-muted uppercase tracking-wide">{{ label }}</span>
			<div class="flex items-center gap-2">
				<USelect
					v-if="tabs.length > 1"
					v-model="active"
					:items="tabs.map(tab => ({ label: tab.label, value: tab.value }))"
					size="xs"
					variant="ghost"
					class="shrink-0"
				/>
				<UButton
					:icon="copied ? 'i-material-symbols-check' : 'i-material-symbols-content-copy-outline'"
					color="neutral"
					variant="ghost"
					size="xs"
					:aria-label="copied ? 'Copied' : 'Copy example'"
					@click="copy(copyText)"
				/>
			</div>
		</div>
		<template
			v-for="tab of tabs"
			:key="tab.value"
		>
			<div
				v-show="active === tab.value"
				class="api-object-pre"
				v-html="tab.html"
			/>
		</template>
	</div>
</template>

<style>
.api-object-pre {
	max-width: 100%;
	max-height: 32rem;
	overflow: auto;
	background-color: var(--ui-bg-muted);
}

.api-object-pre pre.shiki {
	border: 0 !important;
	border-radius: 0 !important;
	margin: 0 !important;
	padding: 0.75rem 1rem;
	font-size: 0.75rem;
	line-height: 1.5;
	background-color: transparent !important;
	white-space: pre-wrap;
	overflow-wrap: normal;
	word-break: normal;
}

.api-object-pre pre.shiki span {
	color: var(--shiki-light);
	background-color: var(--shiki-light-bg);
}

.dark .api-object-pre pre.shiki span {
	color: var(--shiki-dark);
	background-color: var(--shiki-dark-bg);
}
</style>
