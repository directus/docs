<script setup lang="ts">
import type { FlattenedParam } from '~/types';

const props = withDefaults(defineProps<{
	params?: FlattenedParam[];
	param?: FlattenedParam | null;
	depth?: number;
}>(), {
	depth: 0,
	params: undefined,
	param: null,
});

function isRenderable(param: FlattenedParam): boolean {
	if (param.name || param.description || param.type || param.objectRef || param.itemsRef) return true;
	if (param.anyOf?.length) return true;
	if (param.children?.length) return param.children.some(isRenderable);
	return false;
}

function flatten(params: FlattenedParam[]): FlattenedParam[] {
	const out: FlattenedParam[] = [];
	for (const param of params) {
		if (!isRenderable(param)) continue;
		if (!param.name && !param.description && param.children?.length) {
			out.push(...flatten(param.children));
			continue;
		}
		out.push(param);
	}
	return out;
}

const anyOfOptions = computed<FlattenedParam[]>(() => {
	if (props.params || !props.param?.anyOf?.length) return [];
	return props.param.anyOf.filter(isRenderable);
});

const list = computed<FlattenedParam[]>(() => {
	if (props.params) return flatten(props.params);
	if (!props.param || anyOfOptions.value.length > 0) return [];
	if ((props.param.type === 'object' || props.param.type === 'array') && props.param.children) {
		return flatten(props.param.children);
	}
	return isRenderable(props.param) ? [props.param] : [];
});
</script>

<template>
	<ApiParamsAnyOf
		v-if="anyOfOptions.length > 0"
		:params="anyOfOptions"
		:depth="depth"
	/>
	<div
		v-else-if="list.length > 0"
		class="divide-y divide-default"
	>
		<ApiField
			v-for="param of list"
			:key="param.name ?? `${param.type}-${param.description}`"
			:param="param"
			:depth="depth"
		/>
	</div>
</template>
