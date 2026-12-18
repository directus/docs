<script setup lang="ts">
import type { ApiReferenceSchemaEntry } from '~/types';

const props = defineProps<{
	schemas: ApiReferenceSchemaEntry[];
	tagName?: string;
}>();

const route = useRoute();
const openByName = reactive<Record<string, boolean>>({});

const first = computed(() => props.schemas[0]);
const rest = computed(() => props.schemas.slice(1));

function openFromHash(hash: string) {
	const target = hash.replace(/^#/, '');
	const match = rest.value.find(entry => entry.anchor === target);
	if (match) openByName[match.name] = true;
}

function setOpen(name: string, event: Event) {
	openByName[name] = (event.target as HTMLDetailsElement).open;
}

function anchorForName(name: string) {
	return props.schemas.find(entry => entry.name === name)?.anchor ?? `the-${slugify(name)}-schema`;
}

watch(() => route.hash, hash => openFromHash(hash), { immediate: true });
</script>

<template>
	<div class="mt-12 pt-8 border-t border-default">
		<h2 class="text-2xl font-bold text-default mb-6">
			{{ tagName ? `${tagName} Schemas` : 'Schemas' }}
		</h2>

		<ApiObject
			v-if="first && first.schema"
			:schema-key="first.name"
			:display-name="first.displayName"
			:schema="first.schema"
			:section-id="first.anchor"
			:example="first.example"
			:example-html="first.exampleHtml"
			:typescript="first.typescript"
			:typescript-html="first.typescriptHtml"
		/>

		<details
			v-for="entry of rest"
			:id="entry.anchor"
			:key="entry.name"
			class="group border-b border-default py-4 scroll-mt-20"
			:open="openByName[entry.name]"
			@toggle="setOpen(entry.name, $event)"
		>
			<summary class="flex items-center gap-2 cursor-pointer text-default font-medium list-none marker:hidden">
				<UIcon
					name="i-lucide-chevron-right"
					class="size-4 transition-transform group-open:rotate-90"
				/>
				{{ entry.displayName }} Schema
			</summary>

			<p
				v-if="entry.alias"
				class="mt-4 text-sm text-muted"
			>
				{{ entry.displayName }} is identical to
				<ULink
					:to="`#${anchorForName(entry.alias)}`"
					class="text-default hover:text-primary underline-offset-2 hover:underline"
				>
					{{ entry.aliasDisplayName }}
				</ULink>.
			</p>

			<ApiObject
				v-else-if="entry.schema"
				:schema-key="entry.name"
				:display-name="entry.displayName"
				:schema="entry.schema"
				:section-id="null"
				noun="Schema"
				:example="entry.example"
				:example-html="entry.exampleHtml"
				:typescript="entry.typescript"
				:typescript-html="entry.typescriptHtml"
			/>
		</details>
	</div>
</template>
