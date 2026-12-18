<script setup lang="ts">
import type { SchemaLink } from '~/utils/schemaIndex';
import { resolveSchemaLink } from '~/utils/schemaIndex';

const props = defineProps<{
	refName?: string;
}>();

const index = inject<Record<string, SchemaLink>>('schemaIndex', {});
const link = computed(() => resolveSchemaLink(props.refName, index));
</script>

<template>
	<ULink
		v-if="link.href"
		:to="link.href"
		class="text-default hover:text-primary underline-offset-2 hover:underline"
	>
		{{ link.label }}
	</ULink>
	<span v-else>{{ link.label }}</span>
</template>
