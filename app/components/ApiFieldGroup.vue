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
	if (param.name || param.description) return true;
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

const list = computed<FlattenedParam[]>(() => {
	if (props.params) return flatten(props.params);
	if (!props.param) return [];
	if (props.param.anyOf?.length) return flatten(props.param.anyOf);
	if ((props.param.type === 'object' || props.param.type === 'array') && props.param.children) {
		return flatten(props.param.children);
	}
	return isRenderable(props.param) ? [props.param] : [];
});
</script>

<template>
	<div
		v-if="list.length > 0"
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
