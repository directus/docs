<script setup lang="ts">
import { useClipboard } from '@vueuse/core';
import { joinURL } from 'ufo';
import { chatGptPromptUrl, claudePromptUrl } from '~/utils/agent-deeplinks';

const props = defineProps<{
	markdownUrl: string;
}>();

const runtimeConfig = useRuntimeConfig();
const resolvedUrl = computed(() => joinURL(runtimeConfig.app.baseURL || '/', props.markdownUrl));
const cachedMarkdown = ref<string | null>(null);

watch(() => props.markdownUrl, () => {
	cachedMarkdown.value = null;
});

const { copy, copied } = useClipboard({ copiedDuring: 2000 });

async function copyMarkdown() {
	if (cachedMarkdown.value === null) {
		const res = await fetch(resolvedUrl.value);
		if (!res.ok) return;
		cachedMarkdown.value = await res.text();
	}
	await copy(cachedMarkdown.value);
}

function viewAsMarkdown() {
	window.open(resolvedUrl.value, '_blank', 'noopener');
}

function currentPagePrompt() {
	return `Read ${window.location.href} so I can ask questions about it.`;
}

const items = computed(() => [
	{
		label: 'Copy as Markdown',
		description: 'Copy this content as Markdown',
		icon: copied.value ? 'i-material-symbols-check' : 'i-material-symbols-content-copy-outline',
		onSelect: copyMarkdown,
	},
	{
		label: 'View as Markdown',
		description: 'Open this content as plain text',
		icon: 'i-lucide-file-text',
		onSelect: viewAsMarkdown,
	},
	{
		label: 'Open in ChatGPT',
		icon: 'i-simple-icons:openai',
		onSelect: () => navigateTo(chatGptPromptUrl(currentPagePrompt()), { open: { target: '_blank' } }),
	},
	{
		label: 'Open in Claude',
		icon: 'i-simple-icons:anthropic',
		onSelect: () => navigateTo(claudePromptUrl(currentPagePrompt()), { open: { target: '_blank' } }),
	},
]);
</script>

<template>
	<UFieldGroup>
		<UButton
			:icon="copied ? 'i-material-symbols-check' : 'i-material-symbols-content-copy-outline'"
			:label="copied ? 'Copied' : 'Copy'"
			color="neutral"
			size="sm"
			variant="soft"
			@click="copyMarkdown"
		/>
		<UDropdownMenu
			:items="items"
			:content="{ side: 'bottom', align: 'end' }"
		>
			<UButton
				size="sm"
				variant="soft"
				color="neutral"
				icon="i-lucide-chevron-down"
				aria-label="More copy options"
			/>
			<template #item="{ item }">
				<div class="flex gap-2 text-left">
					<UIcon
						v-if="item.icon"
						:name="item.icon"
						class="text-lg shrink-0"
					/>
					<div>
						<p>{{ item.label }}</p>
						<p
							v-if="item.description"
							class="text-xs text-muted"
						>
							{{ item.description }}
						</p>
					</div>
				</div>
			</template>
		</UDropdownMenu>
	</UFieldGroup>
</template>
