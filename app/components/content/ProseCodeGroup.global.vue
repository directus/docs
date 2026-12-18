<script lang="ts">
import UiProseCodeGroup from '@nuxt/ui/components/prose/CodeGroup.vue';
import { cloneVNode, defineComponent, Fragment, h, onMounted, ref, type VNode } from 'vue';
import { getLibraryByLabel } from '~/utils/libraries';

function withIcons(nodes: VNode[]): VNode[] {
	return nodes.flatMap((node) => {
		if (node.type === Fragment && Array.isArray(node.children)) {
			return [h(Fragment, null, withIcons(node.children as VNode[]))];
		}

		const props = (node.props ?? {}) as Record<string, unknown>;
		const label = props.filename || props.label;

		if (label && !props.icon) {
			const icon = getLibraryByLabel(String(label))?.icon;
			if (icon) return [cloneVNode(node, { icon })];
		}

		return [node];
	});
}

function tabRank(node: VNode): number {
	const props = (node.props ?? {}) as Record<string, unknown>;
	const label = String(props.filename || props.label || '').toLowerCase();
	if (label === 'sdk') return 0;
	if (label === 'graphql') return 2;
	return 1;
}

function sortTabs(nodes: VNode[]): VNode[] {
	const flat = nodes.flatMap(node =>
		node.type === Fragment && Array.isArray(node.children)
			? (node.children as VNode[])
			: [node],
	);
	return [...flat].sort((a, b) => tabRank(a) - tabRank(b));
}

function libraryValueForNode(node: VNode): string | null {
	const props = (node.props ?? {}) as Record<string, unknown>;
	const label = props.filename || props.label;
	if (!label) return null;
	return getLibraryByLabel(String(label))?.value ?? null;
}

export default defineComponent({
	name: 'ProseCodeGroup',
	inheritAttrs: false,
	setup(_, { slots, attrs }) {
		const { library, setLibrary } = useUserPreferences();
		const mounted = ref(false);
		const localIndex = ref<string>('0');

		onMounted(() => {
			mounted.value = true;
		});

		return () => {
			const sorted = sortTabs(withIcons(slots.default?.() ?? []));
			const tabLibraries = sorted.map(libraryValueForNode);
			const isLibraryGroup = tabLibraries.length > 0 && tabLibraries.every(Boolean);

			if (!isLibraryGroup || attrs.sync) {
				return h(UiProseCodeGroup, attrs, { default: () => sorted });
			}

			const matchedIndex = mounted.value && library.value
				? tabLibraries.findIndex(value => value === library.value)
				: -1;
			const modelValue = matchedIndex !== -1 ? String(matchedIndex) : localIndex.value;

			return h(UiProseCodeGroup, {
				...attrs,
				modelValue,
				'onUpdate:modelValue': (value: string | undefined) => {
					if (value === undefined) return;
					localIndex.value = value;
					const chosen = tabLibraries[Number(value)];
					if (chosen) setLibrary(chosen);
				},
			}, {
				default: () => sorted,
			});
		};
	},
});
</script>
