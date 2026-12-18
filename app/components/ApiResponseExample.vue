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
	if (!active.value && next[0]) {
		active.value = next[0].code;
	}
}, { immediate: true });

const activeExample = computed(() =>
	examples.value.find(response => response.code === active.value) ?? null,
);

const copyText = computed(() => {
	const source = activeExample.value?.example;
	if (source === undefined || source === null) return '';
	return typeof source === 'string' ? source : JSON.stringify(source, null, 2);
});

const { copy, copied } = useClipboard({ copiedDuring: 2000 });
</script>

<template>
	<div
		v-if="activeExample"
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
		<div
			v-if="activeExample"
			class="api-code-pre"
			v-html="activeExample.exampleHtml"
		/>
	</div>
</template>
