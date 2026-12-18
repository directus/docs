<script setup lang="ts">
import type { FlattenedParam } from '~/types';

withDefaults(defineProps<{
	params: FlattenedParam[];
	depth?: number;
}>(), {
	depth: 0,
});
</script>

<template>
	<div>
		<p
			v-if="params.length > 1"
			class="text-xs text-muted mb-2"
		>
			Any of the following:
		</p>

		<template
			v-for="(child, index) of params"
			:key="child.name ?? `${child.type}-${index}`"
		>
			<ApiField
				:param="child"
				:depth="depth"
			/>
			<USeparator
				v-if="params.length > 1 && index !== params.length - 1"
				label="or"
				class="my-3"
			/>
		</template>
	</div>
</template>
