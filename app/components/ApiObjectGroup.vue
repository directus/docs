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

		<section
			v-if="first && first.schema"
			:id="first.anchor"
			class="lg:flex gap-10 items-start border-b border-default py-8 scroll-mt-32 lg:scroll-mt-20"
		>
			<div class="grow shrink-0 basis-6/12 order-2 lg:order-1">
				<h2 class="text-2xl font-bold text-default mb-2">
					{{ first.displayName }} Object
				</h2>
				<h3 class="text-xs font-medium text-muted uppercase tracking-wide mt-6 mb-2">
					Attributes
				</h3>
				<ApiFieldGroup :param="first.schema" />
			</div>
			<div class="grow w-full lg:basis-6/12 lg:max-w-[480px] lg:min-w-0 order-1 lg:order-2 lg:sticky top-16 mb-6 lg:mb-0">
				<ApiObjectExample
					:label="`${first.displayName} Object`"
					:example="first.example"
					:example-html="first.exampleHtml"
					:typescript="first.typescript"
					:typescript-html="first.typescriptHtml"
				/>
			</div>
		</section>

		<details
			v-for="entry of rest"
			:id="entry.anchor"
			:key="entry.name"
			class="group border-b border-default py-4 scroll-mt-32 lg:scroll-mt-20"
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

			<section
				v-else-if="entry.schema"
				class="lg:flex gap-10 items-start border-b border-default py-8"
			>
				<div class="grow shrink-0 basis-6/12 order-2 lg:order-1">
					<h2 class="text-2xl font-bold text-default mb-2">
						{{ entry.displayName }} Schema
					</h2>
					<h3 class="text-xs font-medium text-muted uppercase tracking-wide mt-6 mb-2">
						Attributes
					</h3>
					<ApiFieldGroup :param="entry.schema" />
				</div>
				<div class="grow w-full lg:basis-6/12 lg:max-w-[480px] lg:min-w-0 order-1 lg:order-2 lg:sticky top-16 mb-6 lg:mb-0">
					<ApiObjectExample
						:label="`${entry.displayName} Schema`"
						:example="entry.example"
						:example-html="entry.exampleHtml"
						:typescript="entry.typescript"
						:typescript-html="entry.typescriptHtml"
					/>
				</div>
			</section>
		</details>
	</div>
</template>
