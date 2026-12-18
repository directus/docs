<script setup lang="ts">
withDefaults(defineProps<{
	label?: string;
}>(), {
	label: 'child attributes',
});

const open = ref(false);
</script>

<template>
	<UCollapsible
		v-model:open="open"
		class="mt-3 collapsible-card"
		:class="{ 'is-open': open }"
	>
		<button
			type="button"
			:class="[
				'inline-flex items-center gap-1.5 text-xs font-medium transition-all duration-200',
				open
					? 'w-full px-4 py-2 border border-default rounded-t-md text-default hover:bg-elevated/50'
					: 'border border-default rounded-md px-3 py-1 text-muted hover:text-default hover:border-toned bg-default',
			]"
		>
			<UIcon
				:name="open ? 'i-lucide-x' : 'i-lucide-plus'"
				class="size-3.5 transition-transform duration-200"
			/>
			{{ open ? 'Hide' : 'Show' }} {{ label }}
		</button>
		<template #content>
			<div class="border border-default border-t-0 rounded-b-md px-4 py-2">
				<slot />
			</div>
		</template>
	</UCollapsible>
</template>

<style scoped>
.collapsible-card :deep([data-state="open"][data-slot="content"]) {
	animation: collapse-down 200ms ease-out;
}

.collapsible-card :deep([data-state="closed"][data-slot="content"]) {
	animation: collapse-up 200ms ease-out;
}

@keyframes collapse-down {
	from {
		height: 0;
		opacity: 0;
	}
	to {
		height: var(--reka-collapsible-content-height);
		opacity: 1;
	}
}

@keyframes collapse-up {
	from {
		height: var(--reka-collapsible-content-height);
		opacity: 1;
	}
	to {
		height: 0;
		opacity: 0;
	}
}

.collapsible-card :deep([data-slot="content"]) {
	overflow: hidden;
}
</style>
