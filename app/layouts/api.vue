<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content';
import type { SchemaLink } from '~/utils/schemaIndex';
import { apiReferenceNavigation, apiReferenceSchemaIndex } from '~/generated/api-reference/meta';

interface ApiNavItem extends ContentNavigationItem {
	to?: string;
	isGroupLabel?: boolean;
	icon?: string;
	children?: ApiNavItem[];
}

interface NavSection {
	label: string | null;
	icon?: string;
	items: ApiNavItem[];
}

const route = useRoute();
const router = useRouter();
const oasNavigation = apiReferenceNavigation as unknown as ApiNavItem[];

provide('schemaIndex', apiReferenceSchemaIndex as unknown as Record<string, SchemaLink>);

function hashOf(item: { path?: string }) {
	return item.path?.split('#')[1] ?? '';
}

function basePathOf(item: { path?: string; to?: string }) {
	return (item.to ?? item.path)?.split('#')[0] ?? '';
}

const activeTagKey = computed(() => {
	const currentPath = route.path.replace(/\/$/, '');
	const tag = oasNavigation.find(item => item.children?.length && basePathOf(item) === currentPath);
	return tag ? (tag.to ?? tag.path) : null;
});

function tocLinksFor(item: ApiNavItem) {
	return (item.children ?? []).map(child => ({
		id: hashOf(child),
		text: child.title ?? '',
	})).filter(link => link.id);
}

const tagRefs = new Map<string, HTMLElement>();

function bindTagRef(item: ApiNavItem, el: unknown) {
	const key = (item.to ?? item.path) ?? '';
	if (!key) return;

	const node = el as { $el?: HTMLElement } | HTMLElement | null;
	const element = node && '$el' in node ? node.$el : node;
	if (element instanceof HTMLElement) tagRefs.set(key, element);
	else tagRefs.delete(key);
}

function scrollActiveTagIntoView() {
	if (!activeTagKey.value) return;

	const el = tagRefs.get(activeTagKey.value);
	if (!el) return;

	const aside = el.closest('.api-aside') as HTMLElement | null;
	if (!aside) return;

	const elTop = el.offsetTop;
	const elBottom = elTop + el.offsetHeight;
	const viewTop = aside.scrollTop;
	const viewBottom = viewTop + aside.clientHeight;
	if (elTop < viewTop || elBottom > viewBottom) {
		aside.scrollTop = Math.max(0, elTop - aside.clientHeight / 2 + el.offsetHeight / 2);
	}
}

onMounted(async () => {
	await nextTick();
	scrollActiveTagIntoView();
});

watch(activeTagKey, async () => {
	await nextTick();
	scrollActiveTagIntoView();
});

function scrollToItem(item: ApiNavItem) {
	const target = item.to ?? item.path;
	if (target) router.push(target);
}

const navSections = computed<NavSection[]>(() => {
	const sections: NavSection[] = [];
	let current: NavSection = { label: null, items: [] };

	for (const item of oasNavigation) {
		if (item.isGroupLabel) {
			if (current.items.length > 0) sections.push(current);
			current = { label: item.title ?? null, icon: item.icon, items: [] };
		}
		else {
			current.items.push(item);
		}
	}

	if (current.items.length > 0) sections.push(current);
	return sections;
});
</script>

<template>
	<UContainer>
		<UPage>
			<template #left>
				<UPageAside class="api-aside">
					<template
						v-for="(section, sectionIndex) of navSections"
						:key="section.label ?? `section-${sectionIndex}`"
					>
						<p
							v-if="section.label"
							class="text-xs font-medium text-dimmed uppercase font-mono tracking-widest mt-6 first:mt-0 mb-2 flex items-center gap-1.5"
						>
							<UIcon
								v-if="section.icon"
								:name="section.icon"
								class="size-3.5"
							/>
							{{ section.label }}
						</p>

						<ul class="flex flex-col -mx-2.5">
							<li
								v-for="item of section.items"
								:key="item.to ?? item.path ?? item.title"
								:ref="el => bindTagRef(item, el)"
								class="min-w-0"
							>
								<NuxtLink
									v-if="item.to"
									:to="item.to"
									class="group relative w-full px-2.5 py-1.5 flex items-center gap-1.5 text-sm hover:text-highlighted transition-colors text-muted"
									active-class="!text-primary font-medium"
								>
									<span class="truncate">{{ item.title }}</span>
								</NuxtLink>
								<button
									v-else
									type="button"
									class="group relative w-full px-2.5 py-1.5 flex items-center gap-1.5 text-sm hover:text-highlighted transition-colors text-muted text-left"
									@click="scrollToItem(item)"
								>
									<span class="truncate">{{ item.title }}</span>
								</button>
								<ApiSidebarToc
									v-if="item.children?.length && (item.to ?? item.path) === activeTagKey"
									class="my-1"
									:links="tocLinksFor(item)"
								/>
							</li>
						</ul>
					</template>
				</UPageAside>
			</template>

			<slot />
		</UPage>
	</UContainer>
</template>

<style>
.api-code-pre {
	max-width: 100%;
	max-height: 400px;
	overflow: auto;
	background-color: var(--ui-bg-muted);
	scrollbar-width: thin;
	scrollbar-color: var(--ui-border-accented) transparent;
}

.api-code-pre--tall {
	max-height: 32rem;
}

.api-code-pre::-webkit-scrollbar {
	width: 8px;
	height: 8px;
}

.api-code-pre::-webkit-scrollbar-thumb {
	background-color: var(--ui-border-accented);
	border-radius: 9999px;
}

.api-code-pre::-webkit-scrollbar-track {
	background: transparent;
}

.api-code-pre pre.shiki {
	border: 0 !important;
	border-radius: 0 !important;
	margin: 0 !important;
	padding: 0.75rem 1rem;
	font-size: 0.75rem;
	line-height: 1.5;
	background-color: transparent !important;
	white-space: pre-wrap;
	overflow-wrap: normal;
	word-break: normal;
}

.api-code-pre pre.shiki span {
	color: var(--shiki-light);
	background-color: var(--shiki-light-bg);
}

.dark .api-code-pre pre.shiki span {
	color: var(--shiki-dark);
	background-color: var(--shiki-dark-bg);
}
</style>
