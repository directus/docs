<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
	value: string;
}>();

function escapeHtml(value: string) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function renderInline(value: string) {
	return escapeHtml(value)
		.replace(/`([^`]+)`/g, '<code>$1</code>')
		.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
		.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

const html = computed(() =>
	props.value
		.split(/\n{2,}/)
		.map(part => `<p>${renderInline(part).replace(/\n/g, '<br>')}</p>`)
		.join(''),
);
</script>

<template>
	<div v-html="html" />
</template>
