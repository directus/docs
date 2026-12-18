<script setup lang="ts">
const route = useRoute();
const menuDrawerOpen = ref(false);
watch(() => route.path, () => { menuDrawerOpen.value = false; });

const { mobileSectionNavigation, currentSection, allSectionItems } = useSectionNavigation();
</script>

<template>
	<div class="flex @min-[40rem]/docs-pane:hidden sticky top-(--ui-header-height) z-10 -mx-4 mb-4 items-center border-b border-dashed border-default bg-default/75 px-4 py-3 backdrop-blur">
		<UDrawer
			v-model:open="menuDrawerOpen"
			direction="left"
			side="left"
			inset
			:handle="false"
			:ui="{ content: 'w-full max-w-2/3' }"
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
