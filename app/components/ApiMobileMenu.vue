<script setup lang="ts">
const route = useRoute();
const menuDrawerOpen = ref(false);
const pendingHash = ref<string | null>(null);

watch(() => [route.path, route.hash], ([, hash]) => {
	if (menuDrawerOpen.value && hash) {
		pendingHash.value = hash;
	}
	menuDrawerOpen.value = false;
});

function handleDrawerNavClick(event: MouseEvent) {
	const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
	if (!target) return;
	const href = target.getAttribute('href') ?? '';
	const hashIndex = href.indexOf('#');
	if (hashIndex === -1) return;
	const hash = href.slice(hashIndex);
	if (hash === route.hash) {
		pendingHash.value = hash;
		menuDrawerOpen.value = false;
	}
}

function handleDrawerCloseAutoFocus(event: Event) {
	if (pendingHash.value) event.preventDefault();
}

function handleDrawerAfterLeave() {
	if (!pendingHash.value) return;
	const hash = pendingHash.value;
	pendingHash.value = null;

	// Wait for the drawer's focus restoration frame, then jump instantaneously so
	// returning focus to the sticky menu button cannot interrupt a smooth scroll.
	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			const id = decodeURIComponent(hash.replace(/^#/, ''));
			const target = document.getElementById(id) ?? document.querySelector(hash) as HTMLElement | null;
			target?.scrollIntoView({ behavior: 'instant', block: 'start' });
		});
	});
}

const { mobileSectionNavigation, currentSection, allSectionItems } = useSectionNavigation();
</script>

<template>
	<div class="flex lg:hidden sticky top-(--ui-header-height) z-10 -mx-4 mb-4 items-center border-b border-dashed border-default bg-default/75 px-4 py-3 backdrop-blur">
		<UDrawer
			v-model:open="menuDrawerOpen"
			direction="left"
			side="left"
			inset
			:handle="false"
			:ui="{ content: 'w-full max-w-2/3' }"
			:content="{ onCloseAutoFocus: handleDrawerCloseAutoFocus }"
			@after:leave="handleDrawerAfterLeave"
		>
			<UButton
				label="Menu"
				icon="i-lucide-menu"
				color="neutral"
				variant="link"
				size="xs"
				aria-label="Open navigation"
			/>
			<template #body>
				<MobileNavSectionSwitcher
					:items="allSectionItems"
					:current-section="currentSection"
				/>
				<p class="text-xs font-medium text-dimmed uppercase font-mono tracking-widest mb-2 flex items-center gap-1">
					<Icon
						v-if="currentSection?.icon"
						:name="currentSection.icon"
						class="size-3.5"
					/>
					{{ currentSection?.label }}
				</p>
				<UContentNavigation
					:navigation="mobileSectionNavigation"
					variant="link"
					highlight
					@click="handleDrawerNavClick"
				>
					<template #link="{ link }">
						<div
							v-if="link.isGroupLabel"
							class="flex items-center gap-1.5 w-full pt-4 mt-2 border-t border-default text-xs font-medium text-dimmed uppercase font-mono tracking-widest"
						>
							<UIcon
								v-if="link.icon"
								:name="link.icon"
								class="size-3.5 shrink-0"
							/>
							{{ link.title }}
						</div>
					</template>
				</UContentNavigation>
			</template>
		</UDrawer>
	</div>
</template>
