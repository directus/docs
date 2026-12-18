<script setup lang="ts">
import type { FlattenedParam } from '~/types';
import slugify from '~/utils/slugify';

withDefaults(defineProps<{
	schemaKey: string;
	displayName: string;
	schema: FlattenedParam | null;
	example?: unknown | null;
	exampleHtml?: string | null;
	typescript?: string;
	typescriptHtml?: string;
	sectionId?: string | null;
	noun?: 'Object' | 'Schema';
}>(), {
	noun: 'Object',
	sectionId: undefined,
});
</script>

<template>
	<section
		:id="sectionId === null ? undefined : (sectionId ?? `the-${slugify(schemaKey)}-schema`)"
		class="lg:flex gap-10 items-start border-b border-default py-8 scroll-mt-20"
	>
		<div class="grow shrink-0 basis-6/12 order-2 lg:order-1">
			<h2 class="text-2xl font-bold text-default mb-2">
				{{ displayName }} {{ noun }}
			</h2>
			<h3 class="text-xs font-medium text-muted uppercase tracking-wide mt-6 mb-2">
				Attributes
			</h3>
			<ApiFieldGroup
				v-if="schema"
				:param="schema"
			/>
		</div>
		<div class="grow w-full lg:basis-6/12 lg:max-w-[480px] lg:min-w-0 order-1 lg:order-2 lg:sticky top-16 mb-6 lg:mb-0">
			<ApiObjectExample
				:label="`${displayName} ${noun}`"
				:example="example"
				:example-html="exampleHtml"
				:typescript="typescript"
				:typescript-html="typescriptHtml"
			/>
		</div>
	</section>
</template>
