<script setup lang="ts">
import { apiReferenceMeta } from '~/generated/api-reference/meta';

definePageMeta({
	layout: 'api',
});

const route = useRoute();
const { data: page } = await useAsyncData(route.path, () => queryCollection('content').path(route.path).first());

if (!page.value) {
	throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true });
}
</script>

<template>
	<UPage>
		<ApiMobileMenu />
		<UPageHeader
			:title="page!.title"
			:description="page!.description"
			:ui="{ title: 'title', headline: 'headline' }"
		>
			<template #headline>
				<div class="space-y-2">
					<UBreadcrumb
						:items="[
							{ 'icon': 'i-lucide-house', 'to': '/', 'aria-label': 'Home' },
							{ label: 'API Reference' },
						]"
					>
						<template #separator>
							<span class="mx-2 text-muted">/</span>
						</template>
					</UBreadcrumb>
					<p>For Directus v{{ apiReferenceMeta.version }}+</p>
				</div>
			</template>
		</UPageHeader>
		<UPageBody prose>
			<LazyContentRenderer
				v-if="page!.body"
				:value="page!"
			/>
		</UPageBody>
	</UPage>
</template>
