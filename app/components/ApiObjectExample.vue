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
		<div
			v-if="activeTab"
			class="api-code-pre api-code-pre--tall"
			v-html="activeTab.html"
		/>
	</div>
</template>
