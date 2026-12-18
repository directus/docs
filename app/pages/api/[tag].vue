<script setup lang="ts">
import type { ApiReferenceTagPage } from '~/types';
import { apiReferenceNavigation } from '~/generated/api-reference/meta';

definePageMeta({
	layout: 'api',
});

const route = useRoute();
const tagSlug = computed(() => String(route.params.tag));
const oasNavigation = apiReferenceNavigation as unknown as Array<{
	title: string;
	to?: string;
	path?: string;
	isGroupLabel?: boolean;
}>;
const apiReferencePages = import.meta.glob<ApiReferenceTagPage>('../../generated/api-reference/tags/*.ts', {
	import: 'default',
});

const { data: apiReferencePage } = await useAsyncData(
	() => `api-reference-${tagSlug.value}`,
	async () => {
		const loader = apiReferencePages[`../../generated/api-reference/tags/${tagSlug.value}.ts`];
		return loader ? await loader() : null;
	},
	{ watch: [tagSlug] },
);

const { data: contentPage } = await useAsyncData(
	() => `api-content-${tagSlug.value}`,
	() => queryCollection('content').path(`/api/${tagSlug.value}`).first(),
	{ watch: [tagSlug] },
);

const tag = computed(() => apiReferencePage.value?.tag);
const operations = computed(() => apiReferencePage.value?.operations ?? []);
const schemas = computed(() => apiReferencePage.value?.schemas ?? []);

const currentPath = computed(() => `/api/${tagSlug.value}`);
const groupLabel = computed(() => {
	let currentGroup: string | null = null;
	for (const item of oasNavigation) {
		if (item.isGroupLabel) {
			currentGroup = item.title;
			continue;
		}
		if ((item.to ?? item.path) === currentPath.value) return currentGroup;
	}
	return null;
});

const breadcrumb = computed(() => {
	const items: Array<Record<string, unknown>> = [
		{ 'icon': 'i-lucide-house', 'to': '/', 'aria-label': 'Home' },
		{ label: 'API Reference', to: '/api' },
	];

	if (groupLabel.value) items.push({ label: groupLabel.value });
	items.push({ label: tag.value?.name ?? contentPage.value?.title ?? tagSlug.value });
	return items;
});

if (!apiReferencePage.value && !contentPage.value) {
	throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true });
}
</script>

<template>
	<UPage v-if="apiReferencePage">
		<ApiMobileMenu />
		<div class="border-b border-default py-8 mb-8 lg:flex gap-10 items-start">
			<div class="border-0 shrink-0 basis-6/12 min-w-0 mb-6 lg:mb-0">
				<div class="flex flex-wrap sm:flex-nowrap items-start justify-between gap-4 mb-4">
					<UPageHeader
						:title="tag!.name"
						class="border-0 min-w-0"
						:ui="{ title: 'title', headline: 'headline' }"
					>
						<template #headline>
							<UBreadcrumb :items="breadcrumb">
								<template #separator>
									<span class="mx-2 text-muted">/</span>
								</template>
							</UBreadcrumb>
						</template>
						<template
							v-if="tag!.description"
							#description
						>
							<div class="text-default [&_p]:my-3 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_code]:text-sm [&_code]:px-1 [&_code]:py-0 [&_code]:bg-elevated [&_code]:rounded-sm [&_code]:border-0 [&_code]:font-normal">
								<ApiInlineMarkdown :value="tag!.description" />
							</div>
						</template>
					</UPageHeader>
					<CopyDocButton
						:markdown-url="apiReferencePage.markdownUrl"
						label="Copy"
						class="shrink-0"
					/>
				</div>
			</div>
			<ApiNav
				:operations="operations"
				class="grow w-full"
			/>
		</div>

		<ApiEndpoint
			v-for="operation of operations"
			:key="operation.method + operation.path"
			:operation="operation"
		/>

		<ApiObjectGroup
			v-if="schemas.length > 0"
			:schemas="schemas"
			:tag-name="tag!.name"
		/>
	</UPage>

	<UPage v-else-if="contentPage">
		<ApiMobileMenu />
		<UPageHeader
			:title="contentPage.title"
			:description="contentPage.description"
			:ui="{ title: 'title', headline: 'headline' }"
		>
			<template #headline>
				<UBreadcrumb :items="breadcrumb">
					<template #separator>
						<span class="mx-2 text-muted">/</span>
					</template>
				</UBreadcrumb>
			</template>
		</UPageHeader>
		<UPageBody prose>
			<LazyContentRenderer
				v-if="contentPage.body"
				:value="contentPage"
			/>
		</UPageBody>
	</UPage>
</template>
