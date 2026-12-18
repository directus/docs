<script setup lang="ts">
import type { ApiReferenceOperation } from '~/types';
import slugify from '~/utils/slugify';

defineProps<{
	operations: ApiReferenceOperation[];
}>();
</script>

<template>
	<nav class="rounded-lg border border-default bg-default overflow-hidden">
		<ULink
			v-for="operation of operations"
			:key="operation.method + operation.path"
			:to="`#${slugify(operation.summary!)}`"
			class="group flex items-center justify-between gap-3 px-4 py-2 hover:bg-elevated transition-colors border-b border-default last:border-0"
		>
			<div class="min-w-0">
				<div class="text-default font-semibold text-xs">
					{{ operation.summary }}
				</div>
				<div class="mt-0.5 font-mono text-xs truncate">
					<span :class="['method', operation.method.toLowerCase()]">{{ operation.method.toUpperCase() }}</span>
					<span class="text-muted ml-2">{{ operation.path }}</span>
				</div>
			</div>
			<UIcon
				name="i-lucide-chevron-right"
				class="size-3.5 shrink-0 text-muted group-hover:text-default transition-colors"
			/>
		</ULink>
	</nav>
</template>

<style scoped>
.method { font-weight: 700; }
.method.get { color: var(--color-success); }
.method.post { color: var(--color-primary); }
.method.put { color: var(--color-warning); }
.method.patch { color: var(--color-warning); }
.method.delete { color: var(--color-error); }
.method.options { color: var(--color-info); }
.method.head { color: var(--color-info); }
</style>
