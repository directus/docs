<script setup lang="ts">
import { useScrollspy } from '@nuxt/ui/composables';

interface TocLink {
	id: string;
	text: string;
}

const props = defineProps<{
	links: TocLink[];
}>();

const route = useRoute();
const router = useRouter();
const nuxtApp = useNuxtApp();
const { activeHeadings, updateHeadings } = useScrollspy();

const linkHeight = 1.75;

const indicatorStyle = computed(() => {
	const active = props.links
		.map((link, index) => ({ index, active: activeHeadings.value.includes(link.id) }))
		.filter(link => link.active);

	if (!active.length) return undefined;

	return {
		'--indicator-size': `${linkHeight * active.length}rem`,
		'--indicator-position': `${active[0]!.index * linkHeight}rem`,
	};
});

function refreshHeadings() {
	if (!props.links.length) {
		updateHeadings([]);
		return;
	}

	const selector = props.links.map(link => `#${CSS.escape(link.id)}`).join(', ');
	const headings = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
	updateHeadings(headings);
}

function scrollTo(id: string) {
	router.push({ path: route.path, hash: `#${id}` });
}

onMounted(async () => {
	await nextTick();
	refreshHeadings();
});

watch(() => props.links, async () => {
	await nextTick();
	refreshHeadings();
}, { flush: 'post', deep: true });

const offLoadingEnd = nuxtApp.hooks.hook('page:loading:end', refreshHeadings);
const offTransitionFinish = nuxtApp.hooks.hook('page:transition:finish', refreshHeadings);

onUnmounted(() => {
	offLoadingEnd();
	offTransitionFinish();
});
</script>

<template>
	<div class="relative">
		<div
			class="absolute ms-2.5 transition-[translate,height] duration-200 h-(--indicator-size) translate-y-(--indicator-position) w-px rounded-full bg-primary"
			:style="indicatorStyle"
		/>
		<ul class="ms-2.5 ps-4 border-s border-default min-w-0">
			<li
				v-for="link of links"
				:key="link.id"
				class="-ms-px min-w-0"
			>
				<a
					:href="`#${link.id}`"
					class="group relative text-sm flex items-center py-1 truncate transition-colors"
					:class="activeHeadings.includes(link.id) ? 'text-primary' : 'text-muted hover:text-default'"
					@click.prevent="scrollTo(link.id)"
				>
					<span class="truncate">{{ link.text }}</span>
				</a>
			</li>
		</ul>
	</div>
</template>
