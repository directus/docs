<script setup lang="ts">
import { apiReferenceNavigation } from '~/generated/api-reference/meta';

const route = useRoute();

// UContentNavigation matches the open group against endpoint paths, which all carry a hash
// that route.path never has, so the active group is set here instead.
const oasNavigation = computed(() => apiReferenceNavigation.map((group) => {
	const active = route.path.replace(/\/$/, '') === group.path;

	return {
		...group,
		active,
		defaultOpen: active,
		children: [...group.children],
	};
}));
</script>

<template>
	<UContainer>
		<UPage>
			<template #left>
				<UPageAside
					:ui="{

					}"
				>
					<UContentNavigation
						:key="route.path"
						:navigation="oasNavigation"
						highlight
						variant="link"
					/>
				</UPageAside>
			</template>

			<slot />
		</UPage>
	</UContainer>
</template>
